package com.tracker.controller;

import com.tracker.model.User;
import com.tracker.service.AIService;
import com.tracker.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AIController {

    @Autowired
    private AIService aiService;

    @Autowired
    private UserService userService;

    @GetMapping("/insights")
    public ResponseEntity<List<String>> getInsights() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User currentUser = (User) userService.loadUserByUsername(authentication.getName());
        return ResponseEntity.ok(aiService.getSpendingInsights(currentUser));
    }
}
