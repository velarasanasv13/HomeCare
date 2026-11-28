package com.homecare.ai;

import com.homecare.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    @PostMapping("/repair-assistant")
    public ResponseEntity<ApiResponse<AiAssistantService.AssistantResponse>> assist(
            @RequestBody AiAssistantService.AssistantRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(aiAssistantService.analyze(request)));
    }
}
