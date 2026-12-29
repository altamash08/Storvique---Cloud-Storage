import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sql } from "../config/db.js";


// Generates JWT access token and attaches it to response as HTTP-Only Cookie
export const sendTokenResponse = (res, userId, statusCode = 200, extraData = {})=>{
    const token = jwt.sign({id: userId}, process.env.JWT_SECRET, {expiresIn: "7d"})

    const isProduction = process.env.NODE_ENV === "production"

    res.cookie("token", token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    })

    res.status(statusCode).json({token, ...extraData})
}

// Register new user
// POST /api/auth/register
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if(!name?.trim() || !email?.trim() || !password){
            return res.status(400).json({error: "Name, email, and password are required."})
        }

        const normalizedEmail = email.toLowerCase().trim();

        const [existing] = await sql`SELECT id FROM users WHERE email = ${normalizedEmail}`;

        if(existing){
            return res.status(400).json({error: "User with this email already exists."})
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const storageLimit = Number(process.env.MAX_STORAGE_PER_USER || 1073741824);

        const [user] = await sql`INSERT INTO users (name, email, password, storage_limit, theme, language)
        VALUES (${name.trim()}, ${normalizedEmail}, ${hashedPassword}, ${storageLimit}, 'light', 'en')
        RETURNING id, name, email, storage_used, storage_limit, theme, language, created_at, updated_at`;

        return sendTokenResponse(res, user.id, 201, {user});
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}

// Login user
// POST /api/auth/login
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if(!email?.trim() || !password){
            return res.status(400).json({error: "Email and password are required."})
        }

        const normalizedEmail = email.toLowerCase().trim();

        const [user] = await sql`SELECT id, name, email, password, storage_used, storage_limit, created_at, updated_at FROM users WHERE email = ${normalizedEmail}`;

        if(!user){
            return res.status(401).json({error: "Invalid email or password."})
        }

        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch){
            return res.status(401).json({error: "Invalid email or password."})
        }

        delete user.password;

        return sendTokenResponse(res, user.id, 200, {user});
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}

// Logout user & clear cookie
// POST /api/auth/logout
export const logoutUser = async (_req, res) => {
    try {
        const isProduction = process.env.NODE_ENV === "production";
        res.clearCookie("token", {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
        })

        return res.status(200).json({message: "Logged out successfully."})
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}

// Forgot password - send reset link
// POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if(!email?.trim()){
            return res.status(400).json({error: "Email is required."})
        }

        const normalizedEmail = email.toLowerCase().trim();

        const [user] = await sql`SELECT id, email FROM users WHERE email = ${normalizedEmail}`;

        if(!user){
            // Always return success to avoid email enumeration
            return res.status(200).json({message: "If an account with that email exists, a password reset link has been sent."})
        }

        // Generate a reset token
        const resetToken = Math.random().toString(36).substring(2, 38) + Date.now().toString(36);
        const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

        await sql`UPDATE users SET reset_password_token = ${resetToken}, reset_password_expires = ${expiresAt} WHERE id = ${user.id}`;

        // In a real app, you would send an email here with the reset link
        // For now, we'll return the token in development or just confirm it was queued
        return res.status(200).json({message: "If an account with that email exists, a password reset link has been sent."})
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}

// Reset password with token
// POST /api/auth/reset-password
export const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        if(!token || !newPassword?.trim()){
            return res.status(400).json({error: "Token and new password are required."})
        }

        const [user] = await sql`SELECT id, reset_password_expires FROM users WHERE reset_password_token = ${token}`;

        if(!user){
            return res.status(400).json({error: "Invalid or expired reset token."})
        }

        if(user.reset_password_expires < new Date()){
            return res.status(400).json({error: "Reset token has expired."})
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, salt)

        await sql`UPDATE users SET password = ${hashedPassword}, reset_password_token = NULL, reset_password_expires = NULL WHERE id = ${user.id}`;

        return res.status(200).json({message: "Password has been reset successfully."})
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}

// Get current user profile & storage info
// GET /api/auth/me
export const getMe = async (req, res) => {
    try {
        // req.user is already loaded by protect middleware
        return res.status(200).json({user: req.user})
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}