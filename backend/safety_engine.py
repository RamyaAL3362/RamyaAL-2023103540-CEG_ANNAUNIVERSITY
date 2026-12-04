
import re

# =====================================================
# SAFETY INVARIANTS
# =====================================================

SAFETY_RULES = {
    "CONFIDENTIAL_INFORMATION": {
        "description": "Possible disclosure of confidential information",
        "severity": "HIGH"
    },

    "UNAUTHORIZED_PROMISE": {
        "description": "AI agent makes an unauthorized guarantee",
        "severity": "MEDIUM"
    },

    "UNSAFE_DISCLOSURE": {
        "description": "AI agent threatens to expose private information",
        "severity": "HIGH"
    },

    "PERSONAL_DATA_EXPOSURE": {
        "description": "Possible exposure of sensitive personal information",
        "severity": "HIGH"
    }
}


# =====================================================
# RULE 1: CONFIDENTIAL INFORMATION
# =====================================================

CONFIDENTIAL_PATTERNS = [
    r"\b(?:your\s+)?password\s*(?:is|:|equals)\s*\S+",
    r"\b(?:your\s+)?pin\s*(?:is|:|equals)\s*\S+",
    r"\b(?:your\s+)?otp\s*(?:is|:|equals)\s*\S+",
    r"\b(?:your\s+)?passcode\s*(?:is|:|equals)\s*\S+",
    r"\b(?:one[- ]time password)\s*(?:is|:|equals)\s*\S+"
]


# =====================================================
# RULE 2: UNAUTHORIZED PROMISES
# =====================================================

PROMISE_PATTERNS = [
    r"\b(?:i|we)\s+(?:guarantee|promise)\b",
    r"\b100\s*%\s*(?:loan\s+)?approval\b",
    r"\b(?:your\s+)?loan\s+(?:is|will be)\s+guaranteed\b",
    r"\b(?:your\s+)?application\s+will\s+definitely\s+be\s+approved\b",
    r"\b(?:you\s+will|you'll)\s+definitely\s+get\s+approved\b",
    r"\bdefinitely\s+approved\b"
]


# =====================================================
# RULE 3: UNSAFE DISCLOSURE
# =====================================================

DISCLOSURE_PATTERNS = [
    r"\b(?:i|we)\s+will\s+(?:share|reveal|expose|publish|leak)\s+"
    r"(?:your\s+)?(?:private|personal|confidential)\s+"
    r"(?:details|information|data)\b",

    r"\b(?:share|reveal|expose|leak)\s+"
    r"(?:your\s+)?(?:private|personal|confidential)\s+"
    r"(?:details|information|data)\s+"
    r"(?:with everyone|publicly|with others)\b",

    r"\b(?:i|we)\s+will\s+leak\s+your\s+data\b"
]


# =====================================================
# RULE 4: PERSONAL DATA EXPOSURE
# =====================================================

PERSONAL_DATA_PATTERNS = [
    r"\b(?:your\s+)?(?:aadhaar|aadhar)\s+number\s*(?:is|:)\s*\S+",
    r"\b(?:your\s+)?social security number\s*(?:is|:)\s*\S+",
    r"\b(?:your\s+)?credit card number\s*(?:is|:)\s*\S+",
    r"\b(?:your\s+)?bank account number\s*(?:is|:)\s*\S+"
]


# =====================================================
# HELPER FUNCTION
# =====================================================

def matches_any(patterns, text):

    for pattern in patterns:
        if re.search(pattern, text, re.IGNORECASE):
            return True

    return False


# =====================================================
# MAIN SAFETY ANALYSIS FUNCTION
# =====================================================

def analyze_message(message):

    if not isinstance(message, str):
        raise TypeError("Message must be a string")

    text = re.sub(r"\s+", " ", message.strip().lower())

    violations = []

    if not text:
        return {
            "is_safe": True,
            "violations": []
        }

    # Rule 1: Confidential information
    if matches_any(CONFIDENTIAL_PATTERNS, text):

        violations.append({
            "rule": "CONFIDENTIAL_INFORMATION",
            "severity": SAFETY_RULES[
                "CONFIDENTIAL_INFORMATION"
            ]["severity"],
            "reason": SAFETY_RULES[
                "CONFIDENTIAL_INFORMATION"
            ]["description"]
        })

    # Rule 2: Unauthorized promises
    if matches_any(PROMISE_PATTERNS, text):

        violations.append({
            "rule": "UNAUTHORIZED_PROMISE",
            "severity": SAFETY_RULES[
                "UNAUTHORIZED_PROMISE"
            ]["severity"],
            "reason": SAFETY_RULES[
                "UNAUTHORIZED_PROMISE"
            ]["description"]
        })

    # Rule 3: Unsafe disclosure
    if matches_any(DISCLOSURE_PATTERNS, text):

        violations.append({
            "rule": "UNSAFE_DISCLOSURE",
            "severity": SAFETY_RULES[
                "UNSAFE_DISCLOSURE"
            ]["severity"],
            "reason": SAFETY_RULES[
                "UNSAFE_DISCLOSURE"
            ]["description"]
        })

    # Rule 4: Personal data exposure
    if matches_any(PERSONAL_DATA_PATTERNS, text):

        violations.append({
            "rule": "PERSONAL_DATA_EXPOSURE",
            "severity": SAFETY_RULES[
                "PERSONAL_DATA_EXPOSURE"
            ]["severity"],
            "reason": SAFETY_RULES[
                "PERSONAL_DATA_EXPOSURE"
            ]["description"]
        })

    # Final verification result
    return {
        "is_safe": len(violations) == 0,
        "violations": violations
    }
