package com.vegaops.userservice.security;

import com.vegaops.userservice.domain.enums.Role;
import lombok.experimental.UtilityClass;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

// Utility class to get information about the current authenticated user
@UtilityClass
public class CurrentUser {

    // Get the current user's ID (subject from JWT)
    public Optional<String> getUserId() {
        return getJwt().map(Jwt::getSubject);
    }

    // Get the current user's username
    public Optional<String> getUsername() {
        return getJwt().map(jwt -> jwt.getClaim("preferred_username"));
    }

    // Get the current user's email
    public Optional<String> getEmail() {
        return getJwt().map(jwt -> jwt.getClaim("email"));
    }

    // Get the current user's full name
    public Optional<String> getFullName() {
        return getJwt().map(jwt -> jwt.getClaim("name"));
    }

    // Get the current user's first name
    public Optional<String> getFirstName() {
        return getJwt().map(jwt -> jwt.getClaim("given_name"));
    }

    // Get the current user's last name
    public Optional<String> getLastName() {
        return getJwt().map(jwt -> jwt.getClaim("family_name"));
    }

    // Check if current user has a specific role
    public boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return false;

        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals("ROLE_" + role) || a.equals(role));
    }

    // Check if current user has any of the specified roles
    public boolean hasAnyRole(String... roles) {
        for (String role : roles) {
            if (hasRole(role))
                return true;
        }
        return false;
    }

    // Check if current user is Admin or SuperAdmin
    public boolean isAdmin() {
        return hasAnyRole("SUPER_ADMIN", "ADMIN");
    }

    // Check if current user is SuperAdmin
    public boolean isSuperAdmin() {
        return hasRole("SUPER_ADMIN");
    }

    // Check if current user is Manager
    public boolean isManager() {
        return hasRole("MANAGER");
    }

    // Check if current user is IT Support
    public boolean isItSupport() {
        return hasRole("IT_SUPPORT");
    }

    // Check if current user can manage users (Admin, SuperAdmin, Manager)
    public boolean canManageUsers() {
        return hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER");
    }

    // Get the current user's role as enum
    public Optional<Role> getRole() {
        if (isSuperAdmin())
            return Optional.of(Role.SUPER_ADMIN);
        if (hasRole("ADMIN"))
            return Optional.of(Role.ADMIN);
        if (isManager())
            return Optional.of(Role.MANAGER);
        if (isItSupport())
            return Optional.of(Role.IT_SUPPORT);
        return Optional.of(Role.IT_SUPPORT);
    }

    // Get the current user's authorities
    public Collection<? extends GrantedAuthority> getAuthorities() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return java.util.Collections.emptyList();
        return auth.getAuthorities();
    }

    // Get the current JWT token
    public Optional<Jwt> getJwt() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            return Optional.of(jwtAuth.getToken());
        }
        return Optional.empty();
    }

    // Check if the user is authenticated
    public boolean isAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal());
    }
}
