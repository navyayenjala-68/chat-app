const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const supabase = require("../config/supabase");
const {
  sendPasswordResetEmail,
} = require("../services/emailService");

/* Register */
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    /* Check Existing User */
    const { data: existingUser } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    /* Hash Password */
    const salt = await bcrypt.genSalt(10);

    const hashedPassword = await bcrypt.hash(
      password,
      salt
    );

    /* Insert User */
    const { data, error } = await supabase
      .from("users")
      .insert([
        {
          username,
          email,
          password: hashedPassword,
        },
      ])
      .select();

    if (error) {
      return res.status(500).json({
        message: error.message,
      });
    }

    res.status(201).json({
      message: "User registered successfully",
      user: data[0],
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

/* Login */
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    /* Find User */
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (!user || error) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    /* Compare Password */
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    /* Create JWT */
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

/* Forgot Password */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const { data: user } = await supabase
      .from("users")
      .select("id, email")
      .eq("email", email)
      .single();

    const response = {
      message:
        "If an account exists, a password reset link has been created.",
    };

    if (!user) {
      return res.status(200).json(response);
    }

    const resetToken = jwt.sign(
      {
        type: "password_reset",
        id: user.id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      }
    );

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")[0]
      .trim();
    const resetLink = `${clientUrl}/?resetToken=${resetToken}`;

    if (process.env.NODE_ENV !== "production") {
      response.resetToken = resetToken;
      response.resetLink = resetLink;
    }

    await sendPasswordResetEmail({
      to: user.email,
      resetLink,
    });

    res.status(200).json(response);
  } catch (error) {
    res.status(500).json({
      message:
        process.env.NODE_ENV === "production"
          ? "Could not send reset email"
          : error.message,
    });
  }
};

/* Reset Password */
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        message: "Reset token and new password are required",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== "password_reset") {
      return res.status(400).json({
        message: "Invalid reset token",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { error } = await supabase
      .from("users")
      .update({
        password: hashedPassword,
      })
      .eq("id", decoded.id)
      .eq("email", decoded.email);

    if (error) {
      return res.status(500).json({
        message: error.message,
      });
    }

    res.status(200).json({
      message: "Password updated successfully. Please login again.",
    });
  } catch (error) {
    res.status(400).json({
      message: "Reset link is invalid or expired",
    });
  }
};

/* Get Users */
const getUsers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, username, email")
      .order("username", {
        ascending: true,
      });

    if (error) {
      return res.status(500).json({
        message: error.message,
      });
    }

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  getUsers,
};
