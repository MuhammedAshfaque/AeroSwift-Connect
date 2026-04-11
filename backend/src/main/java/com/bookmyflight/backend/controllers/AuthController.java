package com.bookmyflight.backend.controllers;

import com.bookmyflight.backend.dto.AuthRequest;
import com.bookmyflight.backend.dto.AuthResponse;
import com.bookmyflight.backend.dto.RegisterRequest;
import com.bookmyflight.backend.models.User;
import com.bookmyflight.backend.repositories.UserRepository;
import com.bookmyflight.backend.security.TokenService;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminRawPassword;

    @Value("${app.admin.password-hash:}")
    private String adminPasswordHash;

    private String effectiveAdminPasswordHash;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          TokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @PostConstruct
    void initAdminCredentials() {
        boolean hasEmail = adminEmail != null && !adminEmail.isBlank();
        boolean hasHash = adminPasswordHash != null && !adminPasswordHash.isBlank();
        boolean hasRaw = adminRawPassword != null && !adminRawPassword.isBlank();

        if (hasEmail && !hasHash && !hasRaw) {
            log.warn("app.admin.email is set without app.admin.password or app.admin.password-hash; admin login is disabled.");
            return;
        }
        if (!hasEmail && (hasHash || hasRaw)) {
            log.warn("Admin password is set without app.admin.email; admin login is disabled.");
            return;
        }
        if (!hasEmail) {
            log.info("Admin credentials are not configured; admin login is disabled.");
            return;
        }

        if (hasHash) {
            String trimmedHash = adminPasswordHash.trim();
            if (!trimmedHash.startsWith("$2a$") && !trimmedHash.startsWith("$2b$") && !trimmedHash.startsWith("$2y$")) {
                log.warn("app.admin.password-hash is not a valid BCrypt hash; admin login is disabled.");
                return;
            }
            this.effectiveAdminPasswordHash = trimmedHash;
        } else {
            this.effectiveAdminPasswordHash = passwordEncoder.encode(adminRawPassword);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody AuthRequest request) {
        if (request == null
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new AuthResponse(null, null, null, "Invalid credentials"));
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (isConfiguredAdminEmail(normalizedEmail)
                && effectiveAdminPasswordHash != null
                && passwordEncoder.matches(request.getPassword(), effectiveAdminPasswordHash)) {
            String token = tokenService.generateToken(normalizedEmail, "ADMIN");
            return ResponseEntity.ok(new AuthResponse(normalizedEmail, "Admin", "ADMIN", token, "Login successful"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (userOpt.isPresent()
                && userOpt.get().getPassword() != null
                && passwordEncoder.matches(request.getPassword(), userOpt.get().getPassword())) {
            User u = userOpt.get();
            String role = (u.getRole() != null && !u.getRole().isBlank()) ? u.getRole().trim() : "USER";
            String token = tokenService.generateToken(u.getEmail(), role);
            return ResponseEntity.ok(new AuthResponse(u.getEmail(), u.getName(), role, token, "Login successful"));
        }

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new AuthResponse(null, null, null, "Invalid credentials"));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {
        if (request == null
                || request.getName() == null || request.getName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthResponse(null, null, null, "Name, email, and password are required"));
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent() || isConfiguredAdminEmail(normalizedEmail)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthResponse(null, null, null, "Email already exists"));
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setName(request.getName().trim());
        user.setRole("USER");

        userRepository.save(user);
        String token = tokenService.generateToken(user.getEmail(), user.getRole());
        return ResponseEntity.ok(new AuthResponse(user.getEmail(), user.getName(), user.getRole(), token, "Registration successful"));
    }

    private boolean isConfiguredAdminEmail(String normalizedEmail) {
        return adminEmail != null && !adminEmail.isBlank()
                && adminEmail.trim().toLowerCase(Locale.ROOT).equals(normalizedEmail);
    }
}
