package com.homecare.storage;

import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/storage")
public class StorageController {

    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");

    @Value("${app.storage.local-dir:uploads}")
    private String localDir;

    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<Map<String, String>>> upload(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            throw new ApiException("File cannot be empty", HttpStatus.BAD_REQUEST);
        }
        if (file.getContentType() == null || !ALLOWED_TYPES.contains(file.getContentType())) {
            throw new ApiException("Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF", HttpStatus.BAD_REQUEST);
        }
        try {
            Path dir = Paths.get(localDir).toAbsolutePath();
            Files.createDirectories(dir);
            String ext = file.getOriginalFilename() != null && file.getOriginalFilename().contains(".")
                    ? file.getOriginalFilename().substring(file.getOriginalFilename().lastIndexOf('.'))
                    : ".jpg";
            String filename = UUID.randomUUID() + ext;
            Path dest = dir.resolve(filename);
            file.transferTo(dest.toFile());
            return ResponseEntity.ok(ApiResponse.ok("File uploaded", Map.of("url", "/uploads/" + filename)));
        } catch (Exception e) {
            throw new ApiException("File upload failed", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
