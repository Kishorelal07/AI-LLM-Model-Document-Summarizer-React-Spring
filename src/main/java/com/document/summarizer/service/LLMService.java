package com.document.summarizer.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.ArrayList;
import java.util.List;

@Service
@Slf4j
public class LLMService {

    @Value("${llm.api.url:https://api.cohere.com/v2/chat}")
    private String llmApiUrl;

    @Value("${llm.api.key:}")
    private String llmApiKey;

    @Value("${llm.model:command-a-03-2025}")
    private String llmModel;

    @Value("${llm.max-chunk-size:3000}")
    private int maxChunkSize;

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    public LLMService() {
        this.webClient = WebClient.builder()
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
        this.objectMapper = new ObjectMapper();
    }

    /**--------------------------------------------------------------------
     * MAIN SUMMARY FUNCTION
     *-------------------------------------------------------------------*/
    public String generateSummary(String text) {

        // If no API KEY -> Return fallback
        if (llmApiKey == null || llmApiKey.isEmpty()) {
            log.warn("LLM API key not configured, using fallback summarization");
            return generateFallbackSummary(text);
        }

        // For small content (< max chunk size)
        if (text.length() <= maxChunkSize) {
            return callCohereChat(text);
        }

        // --------- Handle large text by chunking ---------
        List<String> chunks = chunkText(text);
        List<String> chunkSummaries = new ArrayList<>();

        for (String chunk : chunks) {
            chunkSummaries.add(
                    callCohereChat(chunk)
            );
        }

        String combinedSummaries = String.join("\n\n", chunkSummaries);

        // If still too long -> summarize summaries again
        if (combinedSummaries.length() > maxChunkSize) {
            return callCohereChat(combinedSummaries);
        }

        return callCohereChat(combinedSummaries);
    }

    /**--------------------------------------------------------------------
     * CALL COHERE CHAT API
     *-------------------------------------------------------------------*/
    private String callCohereChat(String text) {
        try {
            String requestBody = buildRequestBody(text);

            log.info("Calling Cohere Chat API with model: {}", llmModel);

            String response = webClient.post()
                    .uri(llmApiUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + llmApiKey)
                    .bodyValue(requestBody)
                    .retrieve()
                    .onStatus(status -> status.isError(), clientResponse -> {
                        log.error("Cohere API returned error status: {}", clientResponse.statusCode());
                        return clientResponse.bodyToMono(String.class)
                                .doOnNext(errorBody -> log.error("Cohere API error response: {}", errorBody))
                                .then(Mono.error(new RuntimeException("Cohere API error: " + clientResponse.statusCode())));
                    })
                    .bodyToMono(String.class)
                    .block();

            if (response == null || response.isEmpty()) {
                log.error("Cohere API returned empty response");
                return generateFallbackSummary(text);
            }

            return parseCohereResponse(response);

        } catch (Exception e) {
            log.error("Error contacting Cohere API → {}", e.getMessage(), e);
            if (e.getCause() != null) {
                log.error("Root cause: {}", e.getCause().getMessage());
            }
            return generateFallbackSummary(text);
        }
    }

    /**--------------------------------------------------------------------
     * BUILD REQUEST BODY FOR COHERE CHAT
     *-------------------------------------------------------------------*/
    private String buildRequestBody(String text) {
        try {
            CohereRequest req = new CohereRequest(llmModel, text);
            return objectMapper.writeValueAsString(req);
        } catch (Exception e) {
            throw new RuntimeException("Error building request body", e);
        }
    }

    /**--------------------------------------------------------------------
     * PARSE COHERE RESPONSE
     *-------------------------------------------------------------------*/
    private String parseCohereResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);

            // Check for error response
            if (root.has("error")) {
                JsonNode error = root.get("error");
                String errorMessage = error.has("message") ? error.get("message").asText() : "Unknown error";
                log.error("Cohere API error: {}", errorMessage);
                throw new RuntimeException("Cohere API error: " + errorMessage);
            }

            // Extract text from response.message.content[0].text
            JsonNode messageNode = root.get("message");
            if (messageNode != null) {
                JsonNode contentArray = messageNode.get("content");
                if (contentArray != null && contentArray.isArray() && contentArray.size() > 0) {
                    JsonNode firstContent = contentArray.get(0);
                    if (firstContent.has("text")) {
                        String content = firstContent.get("text").asText();
                        log.info("Successfully received summary from Cohere (length: {})", content.length());
                        return content;
                    }
                }
            }

            log.error("Unexpected Cohere response structure: {}", response);
            return "Unable to generate summary.";

        } catch (Exception e) {
            log.error("Error parsing Cohere response: {}", e.getMessage(), e);
            throw new RuntimeException("Error parsing Cohere response: " + e.getMessage(), e);
        }
    }

    /**--------------------------------------------------------------------
     * TEXT CHUNKING FOR LARGE DOCUMENTS
     *-------------------------------------------------------------------*/
    private List<String> chunkText(String text) {
        List<String> chunks = new ArrayList<>();
        String[] sentences = text.split("(?<=[.!?])\\s+");

        StringBuilder current = new StringBuilder();

        for (String s : sentences) {
            if (current.length() + s.length() > maxChunkSize) {
                chunks.add(current.toString());
                current = new StringBuilder();
            }
            current.append(s).append(" ");
        }

        if (current.length() > 0) {
            chunks.add(current.toString());
        }

        return chunks;
    }

    /**--------------------------------------------------------------------
     * SIMPLE FALLBACK SUMMARY
     *-------------------------------------------------------------------*/
    private String generateFallbackSummary(String text) {
        String[] sentences = text.split("[.!?]+");
        int limit = Math.max(1, sentences.length / 3);

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < limit; i++) {
            sb.append(sentences[i].trim()).append(". ");
        }

        return sb.toString().trim();
    }

    /**--------------------------------------------------------------------
     * REQUEST MODELS FOR COHERE
     *-------------------------------------------------------------------*/
    private static class CohereRequest {
        public String model;
        public List<Message> messages;

        public CohereRequest(String model, String prompt) {
            this.model = model;
            this.messages = List.of(
                    new Message("system", "You are a helpful assistant and expert summarizer."),
                    new Message("user", prompt)
            );
        }
    }

    private static class Message {
        public String role;
        public String content;

        public Message(String role, String content) {
            this.role = role;
            this.content = content;
        }
    }
}
