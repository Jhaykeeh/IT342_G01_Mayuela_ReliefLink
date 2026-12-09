package edu.cit.mayuela.relieflink_backend.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

@Service
@Slf4j
public class GeocodingService {
    private final String apiKey;
    private final String geocodeUrl;
    private final RestClient restClient;

    public GeocodingService(@Value("${app.maps.api-key:}") String apiKey,
                            @Value("${app.maps.geocode-url}") String geocodeUrl) {
        this.apiKey = apiKey;
        this.geocodeUrl = geocodeUrl;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(5));
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    public Optional<double[]> geocode(String address) {
        if (apiKey == null || apiKey.isBlank() || address == null || address.isBlank()) {
            return Optional.empty();
        }
        try {
            String uri = UriComponentsBuilder.fromUriString(geocodeUrl)
                    .queryParam("address", address.trim())
                    .queryParam("key", apiKey)
                    .build()
                    .toUriString();
            GeocodeResponse response = restClient.get().uri(uri).retrieve().body(GeocodeResponse.class);
            if (response == null || response.results() == null || response.results().isEmpty()
                    || response.results().get(0).geometry() == null
                    || response.results().get(0).geometry().location() == null) {
                log.warn("Google geocoding returned no coordinates for address '{}'", address);
                return Optional.empty();
            }
            Location location = response.results().get(0).geometry().location();
            if (location.lat() == null || location.lng() == null) {
                return Optional.empty();
            }
            return Optional.of(new double[]{location.lat(), location.lng()});
        } catch (RuntimeException ex) {
            log.warn("Google geocoding failed for address '{}': {}", address, ex.getMessage());
            return Optional.empty();
        }
    }

    private record GeocodeResponse(List<Result> results, String status) {}
    private record Result(Geometry geometry) {}
    private record Geometry(Location location) {}
    private record Location(Double lat, Double lng) {}
}
