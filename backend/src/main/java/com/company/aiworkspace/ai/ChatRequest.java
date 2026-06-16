package com.company.aiworkspace.ai;

import jakarta.validation.constraints.NotBlank;

public record ChatRequest(String provider, String model, @NotBlank String prompt, String system, String module) {}
