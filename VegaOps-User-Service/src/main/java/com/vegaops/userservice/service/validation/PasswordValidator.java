package com.vegaops.userservice.service.validation;

import com.vegaops.userservice.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class PasswordValidator {

    @Value("${app.password.min-length:8}")
    private int minimumPasswordLength;

    @Value("${app.password.require-uppercase:true}")
    private boolean requireUppercaseLetter;

    @Value("${app.password.require-lowercase:true}")
    private boolean requireLowercaseLetter;

    @Value("${app.password.require-digit:true}")
    private boolean requireDigit;

    @Value("${app.password.require-special:true}")
    private boolean requireSpecialCharacter;

    // validate password strength
    public void validatePasswordStrength(String password) {
        if (password == null || password.isBlank()) {
            throw new BadRequestException("Password cannot be empty");
        }

        validateMinimumLength(password);
        validateCharacterRequirements(password);
    }

    // validate min lenght
    private void validateMinimumLength(String password) {
        if (password.length() < minimumPasswordLength) {
            throw new BadRequestException(
                    String.format("Password must be at least %d characters long", minimumPasswordLength)
            );
        }
    }

    // Validate password meets character type requirements
    private void validateCharacterRequirements(String password) {
        boolean hasUppercaseLetter = false;
        boolean hasLowercaseLetter = false;
        boolean hasDigit = false;
        boolean hasSpecialCharacter = false;

        for (char character : password.toCharArray()) {
            if (Character.isUpperCase(character)) {
                hasUppercaseLetter = true;
            } else if (Character.isLowerCase(character)) {
                hasLowercaseLetter = true;
            } else if (Character.isDigit(character)) {
                hasDigit = true;
            } else {
                hasSpecialCharacter = true;
            }
        }

        StringBuilder missingRequirements = new StringBuilder();

        if (requireUppercaseLetter && !hasUppercaseLetter) {
            missingRequirements.append("an uppercase letter, ");
        }
        if (requireLowercaseLetter && !hasLowercaseLetter) {
            missingRequirements.append("a lowercase letter, ");
        }
        if (requireDigit && !hasDigit) {
            missingRequirements.append("a digit, ");
        }
        if (requireSpecialCharacter && !hasSpecialCharacter) {
            missingRequirements.append("a special character, ");
        }

        if (missingRequirements.length() > 0) {
            // Remove trailing comma and space
            String requirements = missingRequirements.substring(0, missingRequirements.length() - 2);
            throw new BadRequestException("Password must contain at least: " + requirements);
        }
    }
}
