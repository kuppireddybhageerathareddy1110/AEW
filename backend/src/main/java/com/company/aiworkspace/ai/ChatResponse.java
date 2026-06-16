package com.company.aiworkspace.ai;

public record ChatResponse(String provider, String model, String content, long latencyMs) {}
