import { Router } from "express";
import { 
    registerUser, 
    verifyOtpAndFinalizeRegister, 
    resendOtp, 
    loginUser, 
    logoutUser, 
    forgotPasswordRequest,
    resetForgotPassword,
    getCurrentUser
} from "../controllers/auth.controllers.js"; // Ensure this matches your path
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { userRegisterValidator, userLoginValidator, userForgotPasswordValidator, userResetForgotPasswordValidator } from "../validators/index.js";
import { validate } from "../middlewares/validator.middleware.js";

const router = Router();

router.route("/register").post(
    userRegisterValidator(), 
    validate, 
    registerUser
);

router.route("/verify-otp").post(
    verifyOtpAndFinalizeRegister
);

router.route("/resend-otp").post(
    resendOtp
);

router.route("/login").post(
    userLoginValidator(), 
    validate, 
    loginUser
);

router.route("/forgot-password").post(
    userForgotPasswordValidator(),
    validate,
    forgotPasswordRequest
)

router.route("/reset-password/:resetToken").post(
    userResetForgotPasswordValidator(),
    validate,
    resetForgotPassword
)

// PROTECTED ROUTES (Requires Active Access Token)

router.route("/logout").post(
    verifyJWT, 
    logoutUser
);

router.route("/current-user").get(
    verifyJWT,
    getCurrentUser
)

export default router;