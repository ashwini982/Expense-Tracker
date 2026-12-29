package com.tracker.dto;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String email;
    private String password;
    private String avatar;
}
