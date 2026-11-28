package com.homecare.ai;

import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiAssistantService {

    private final HomeServiceRepository serviceRepository;

    @Value("${app.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    public AssistantResponse analyze(AssistantRequest req) {
        String promptText = req.getMessage() != null ? req.getMessage() : "";
        String lower = promptText.toLowerCase();
        boolean isDangerous = lower.contains("gas leak") || lower.contains("spark") || lower.contains("smoke")
                || lower.contains("short circuit") || lower.contains("burning smell") || lower.contains("live wire");

        List<HomeService> allServices = serviceRepository.findByActiveTrue();
        List<SuggestedServiceDto> matched = matchServicesFromDatabase(lower, allServices);

        String aiReply = null;
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            aiReply = callGemini(promptText, req.getImageBase64(), req.getImageMimeType(), allServices);
        }

        if (aiReply == null || aiReply.isBlank()) {
            aiReply = buildSmartFallbackReply(lower, matched, isDangerous);
        }

        String safetyWarning = isDangerous
                ? "SAFETY ALERT: Turn off the main power breaker or gas valve immediately, evacuate if you smell gas, and do NOT attempt DIY repairs. Book an emergency certified technician."
                : null;

        return AssistantResponse.builder()
                .reply(aiReply)
                .safetyWarning(safetyWarning)
                .emergencyRecommended(isDangerous || lower.contains("burst") || lower.contains("flood"))
                .suggestedServices(matched)
                .disclaimer("AI guidance is advisory only. Final diagnosis and pricing are confirmed on-site by a verified technician.")
                .build();
    }

    private String callGemini(String userMessage, String imageBase64, String mimeType, List<HomeService> services) {
        try {
            String catalogSummary = services.stream()
                    .map(s -> s.getId() + ":" + s.getName() + " (" + s.getCategory().getName() + ", ₹" + s.getBasePrice() + ")")
                    .reduce((a, b) -> a + "; " + b).orElse("");

            String systemInstruction = "You are HomeCare AI Repair Assistant. Suggest possible problem categories and relevant HomeCare services from this catalog: ["
                    + catalogSummary + "]. Never guarantee a diagnosis. If electrical sparking or gas leak is mentioned, warn the user to stay safe and not DIY.";

            List<Map<String, Object>> parts = new ArrayList<>();
            parts.add(Map.of("text", systemInstruction + "\n\nCustomer issue: " + userMessage));
            if (imageBase64 != null && !imageBase64.isBlank()) {
                parts.add(Map.of("inlineData", Map.of(
                        "mimeType", mimeType != null ? mimeType : "image/jpeg",
                        "data", imageBase64
                )));
            }

            Map<String, Object> body = Map.of("contents", List.of(Map.of("parts", parts)));
            RestClient client = RestClient.create();
            Map<?, ?> response = client.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel + ":generateContent?key=" + geminiApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("candidates") instanceof List<?> candidates && !candidates.isEmpty()) {
                Object first = candidates.get(0);
                if (first instanceof Map<?, ?> cMap && cMap.get("content") instanceof Map<?, ?> content
                        && content.get("parts") instanceof List<?> resParts && !resParts.isEmpty()) {
                    Object p0 = resParts.get(0);
                    if (p0 instanceof Map<?, ?> pMap && pMap.get("text") != null) {
                        return pMap.get("text").toString();
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Gemini API call failed, using local catalog matcher: {}", e.getMessage());
        }
        return null;
    }

    private List<SuggestedServiceDto> matchServicesFromDatabase(String lower, List<HomeService> all) {
        List<HomeService> hits = new ArrayList<>();
        for (HomeService s : all) {
            String cat = s.getCategory().getName().toLowerCase();
            String name = s.getName().toLowerCase();
            if ((lower.contains("leak") || lower.contains("tap") || lower.contains("pipe") || lower.contains("sink") || lower.contains("water")) && cat.contains("plumb")) {
                hits.add(s);
            } else if ((lower.contains("switch") || lower.contains("wire") || lower.contains("fan") || lower.contains("light") || lower.contains("spark") || lower.contains("power")) && cat.contains("electr")) {
                hits.add(s);
            } else if ((lower.contains("ac") || lower.contains("cool") || lower.contains("air")) && cat.contains("ac")) {
                hits.add(s);
            } else if ((lower.contains("door") || lower.contains("hinge") || lower.contains("lock") || lower.contains("wood")) && cat.contains("carpent")) {
                hits.add(s);
            } else if ((lower.contains("clean") || lower.contains("stain") || lower.contains("dust")) && cat.contains("clean")) {
                hits.add(s);
            } else if ((lower.contains("paint") || lower.contains("wall") || lower.contains("crack")) && cat.contains("paint")) {
                hits.add(s);
            } else if ((lower.contains("wash") || lower.contains("fridge") || lower.contains("appliance")) && cat.contains("appliance")) {
                hits.add(s);
            } else if ((lower.contains("pest") || lower.contains("cockroach") || lower.contains("ant") || lower.contains("termite")) && cat.contains("pest")) {
                hits.add(s);
            } else if (!lower.isBlank() && (name.contains(lower) || cat.contains(lower))) {
                hits.add(s);
            }
        }
        if (hits.isEmpty() && !all.isEmpty()) {
            hits.add(all.get(0));
        }
        return hits.stream().limit(3).map(s -> SuggestedServiceDto.builder()
                .serviceId(s.getId())
                .serviceName(s.getName())
                .categoryName(s.getCategory().getName())
                .basePrice(s.getBasePrice().toPlainString())
                .emergencyEligible(s.isEmergencyEligible())
                .build()).toList();
    }

    private String buildSmartFallbackReply(String lower, List<SuggestedServiceDto> matched, boolean dangerous) {
        if (dangerous) {
            return "This sounds like a potentially hazardous electrical or gas issue. Please turn off the main power or gas supply from a safe distance and book an emergency certified specialist below.";
        }
        if (matched.isEmpty()) {
            return "Could you describe the issue in a bit more detail or upload a photo? I can help match you with the right HomeCare specialist.";
        }
        SuggestedServiceDto top = matched.get(0);
        return "This may be a " + top.getCategoryName() + " issue. While a technician should inspect it on-site, you can check for any visible shut-off valves or loose fittings safely. Would you like to explore '" + top.getServiceName() + "' starting at ₹" + top.getBasePrice() + "?";
    }

    @Data
    public static class AssistantRequest {
        private String message;
        private String imageBase64;
        private String imageMimeType;
    }

    @Data @Builder
    public static class SuggestedServiceDto {
        private Long serviceId;
        private String serviceName;
        private String categoryName;
        private String basePrice;
        private boolean emergencyEligible;
    }

    @Data @Builder
    public static class AssistantResponse {
        private String reply;
        private String safetyWarning;
        private boolean emergencyRecommended;
        private List<SuggestedServiceDto> suggestedServices;
        private String disclaimer;
    }
}
