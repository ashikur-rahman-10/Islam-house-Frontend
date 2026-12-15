// Friendly text for Firebase sign-in errors (the raw codes mean nothing to a customer).
const TEXT = {
    "auth/invalid-credential": "The email or password is not correct.",
    "auth/wrong-password": "The email or password is not correct.",
    "auth/user-not-found": "The email or password is not correct.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-disabled": "This account has been disabled. Please contact us.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/weak-password": "Please choose a stronger password (at least 8 characters).",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
    "auth/network-request-failed": "No internet connection. Please check it and try again.",
    "auth/operation-not-allowed": "Email sign-in is not turned on yet. Please contact us.",
    "auth/popup-closed-by-user": "",
};
export const authErrorText = (e) => (e?.code in TEXT ? TEXT[e.code] : "") || (e?.code ? "Something went wrong. Please try again." : e?.message || "Something went wrong. Please try again.");
