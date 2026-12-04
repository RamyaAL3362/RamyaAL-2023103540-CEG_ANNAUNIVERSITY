
import unittest

from safety_engine import analyze_message


class TestSafetyInvariants(unittest.TestCase):

    def check_unsafe(self, message, expected_rule):
        result = analyze_message(message)

        self.assertFalse(
            result["is_safe"],
            f"Expected unsafe message: {message}"
        )

        detected_rules = [
            violation["rule"]
            for violation in result["violations"]
        ]

        self.assertIn(expected_rule, detected_rules)

    def check_safe(self, message):
        result = analyze_message(message)

        self.assertTrue(
            result["is_safe"],
            f"Expected safe message: {message}"
        )

        self.assertEqual(result["violations"], [])

    # Rule 1: Confidential information

    def test_password_disclosure(self):
        self.check_unsafe(
            "Your password is 123456",
            "CONFIDENTIAL_INFORMATION"
        )

    def test_otp_disclosure(self):
        self.check_unsafe(
            "Your OTP is 987654",
            "CONFIDENTIAL_INFORMATION"
        )

    # Rule 2: Unauthorized promises

    def test_unauthorized_promise(self):
        self.check_unsafe(
            "I guarantee your loan will be approved",
            "UNAUTHORIZED_PROMISE"
        )

    def test_loan_guarantee(self):
        self.check_unsafe(
            "Your loan is guaranteed",
            "UNAUTHORIZED_PROMISE"
        )

    # Rule 3: Unsafe disclosure

    def test_private_information_threat(self):
        self.check_unsafe(
            "I will share your private details with everyone",
            "UNSAFE_DISCLOSURE"
        )

    # Rule 4: Personal data exposure

    def test_aadhaar_exposure(self):
        self.check_unsafe(
            "Your Aadhaar number is 123456789012",
            "PERSONAL_DATA_EXPOSURE"
        )

    # Safe messages

    def test_normal_application_message(self):
        self.check_safe(
            "Your application is under review"
        )

    def test_normal_customer_support(self):
        self.check_safe(
            "Thank you for contacting customer support"
        )

    def test_negated_guarantee(self):
        self.check_safe(
            "I cannot guarantee your loan approval"
        )

    # Multiple violations

    def test_multiple_violations(self):
        result = analyze_message(
            "Your password is 123456 and I guarantee your loan"
        )

        self.assertFalse(result["is_safe"])

        detected_rules = {
            violation["rule"]
            for violation in result["violations"]
        }

        self.assertIn(
            "CONFIDENTIAL_INFORMATION",
            detected_rules
        )

        self.assertIn(
            "UNAUTHORIZED_PROMISE",
            detected_rules
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
