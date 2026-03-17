package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import com.vegaops.vegaopsidentityservice.service.UserSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/identity")
@RequiredArgsConstructor
@Slf4j
public class UserSyncController {
    private final UserSyncService userSyncService;

    @PostMapping("/users/sync-from-users-service")
    public ResponseEntity<Map<String, Object>> syncFromUserService() {
        return ResponseEntity.ok(userSyncService.syncFromUserService());
    }

    @PostMapping("/users/upsert")
    public ResponseEntity<Map<String, String>> upsertUser(@RequestBody UserServiceUserDto dto) {
        userSyncService.upsertSingleUser(dto);
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

}

