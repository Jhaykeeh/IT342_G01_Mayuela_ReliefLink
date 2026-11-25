package edu.cit.mayuela.relieflink_backend.service;

import edu.cit.mayuela.relieflink_backend.model.PasswordResetToken;
import edu.cit.mayuela.relieflink_backend.model.User;
import edu.cit.mayuela.relieflink_backend.repository.PasswordResetTokenRepository;
import edu.cit.mayuela.relieflink_backend.repository.UserRepository;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
@Slf4j
@RequiredArgsConstructor
public class PasswordResetService {
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.mail.host:}")
    private String mailHost;

    @Value("${app.mail.from:no-reply@relieflink.local}")
    private String mailFrom;

    @Value("${app.reset.url:http://localhost:5173/reset-password}")
    private String resetUrl;

    @Transactional
    public void requestReset(String email) {
        Optional<User> found = userRepository.findByEmail(email.trim().toLowerCase());
        if (found.isEmpty()) {
            log.info("Password reset requested for an unregistered email; no message sent");
            return;
        }
        User user = found.get();

        List<PasswordResetToken> previous = tokenRepository.findByUserIdAndUsedFalse(user.getId());
        previous.forEach(token -> token.setUsed(true));
        if (!previous.isEmpty()) tokenRepository.saveAll(previous);

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(hash(token))
                .expiresAt(Instant.now().plus(Duration.ofMinutes(15)))
                .used(false)
                .build());

        deliver(user.getEmail(), token);
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken reset = tokenRepository.findByTokenHash(hash(token))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid password reset token"));
        if (reset.isUsed()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This password reset link has already been used");
        }
        if (reset.getExpiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This password reset link has expired");
        }
        User user = reset.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        reset.setUsed(true);
        tokenRepository.save(reset);
    }

    private void deliver(String email, String token) {
        String link = resetUrl + "?token=" + token;
        if (mailHost == null || mailHost.isBlank()) {
            log.info("SMTP not configured - password reset link for {}: {}", email, link);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(mailFrom);
            helper.setTo(email);
            helper.setSubject("ReliefLink password reset");
            helper.setText("Hello,\n\nUse this link to reset your ReliefLink password. It expires in 15 minutes.\n\n"
                    + link + "\n\nIf you did not request this, you can ignore this message.\n\n- ReliefLink team");
            mailSender.send(message);
            log.info("Password reset email sent to {}", email);
        } catch (MessagingException | MailException ex) {
            log.warn("Email delivery failed - console fallback link for {}: {}", email, link);
        }
    }

    private String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }
}
