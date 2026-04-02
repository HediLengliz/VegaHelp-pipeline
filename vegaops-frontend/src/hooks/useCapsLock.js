import { useState, useCallback } from "react";

/**
 * Custom hook for detecting Caps Lock state on input fields.
 * Returns state and event handlers to attach to inputs.
 */
export const useCapsLock = () => {
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [capsLockField, setCapsLockField] = useState(null);

  const handleKeyEvent = useCallback((e) => {
    const fieldName = e.target.name;
    if (e.key === "CapsLock") {
      setIsCapsLockOn((prev) => !prev);
    } else {
      setIsCapsLockOn(e.getModifierState("CapsLock"));
    }
    setCapsLockField(fieldName);
  }, []);

  const handleFieldBlur = useCallback(() => {
    setCapsLockField(null);
  }, []);

  const isActiveFor = useCallback(
    (fieldName) => isCapsLockOn && capsLockField === fieldName,
    [isCapsLockOn, capsLockField],
  );

  return {
    isCapsLockOn,
    capsLockField,
    handleKeyEvent,
    handleFieldBlur,
    isActiveFor,
  };
};
