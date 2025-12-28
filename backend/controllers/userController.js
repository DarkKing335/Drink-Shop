const { validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const { sendPasswordResetEmail } = require("../utils/email");
const {
  buildSafeRegex,
  isValidMongoQuery,
  validateObjectFields,
} = require("../utils/queryUtils");
const path = require("path");
const fs = require("fs");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  USER_ROLES,
} = require("../utils/constants");
const createLogger = require("../utils/logger");
const logger = createLogger("UserController");

// Generate JWT token with role
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// @desc    Register new user
// @route   POST /api/users/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { name, email, password, phone } = req.body;

    // Validate password strength BEFORE any DB operations
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least 8 characters, including uppercase, lowercase, number, and special character",
      });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      phone,
    });

    // Generate token with role
    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
      token,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/users/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { email, password } = req.body;

    // Check for user (include password field)
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Block login if user is locked
    if (user.status === "locked") {
      return res.status(403).json({
        success: false,
        message: "Account is locked. Please contact support.",
      });
    }

    // Generate token with role
    const token = generateToken(user._id, user.role);

    // Convert to plain object and remove password
    const userObject = user.toObject();
    delete userObject.password;

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: userObject,
      token,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/users/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/me
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address, email } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;

    // ENHANCEMENT: Allow email updates with validation
    if (email && email !== req.user.email) {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email format",
        });
      }

      // Check if email is already taken by another user
      const existingUser = await User.findOne({ email });
      if (
        existingUser &&
        existingUser._id.toString() !== req.user._id.toString()
      ) {
        return res.status(400).json({
          success: false,
          message: "Email is already in use by another account",
        });
      }

      updateData.email = email.toLowerCase();
      logger.info("User email updated", {
        userId: req.user._id,
        newEmail: email,
      });
    }

    if (address) {
      let parsedAddress = null;

      if (typeof address === "string") {
        // Try to parse JSON string
        try {
          parsedAddress = JSON.parse(address);
        } catch {
          // Not valid JSON, treat as street text
          parsedAddress = { street: address };
        }
      } else if (typeof address === "object" && address !== null) {
        parsedAddress = address;
      } else {
        return res
          .status(400)
          .json({ success: false, message: "Invalid address format" });
      }

      // SECURITY: Validate address object structure
      // Only allow expected fields: street, city, state, zipCode, country
      const allowedAddressFields = [
        "street",
        "city",
        "state",
        "zipCode",
        "country",
      ];
      validateObjectFields(parsedAddress, allowedAddressFields);

      // SECURITY: Ensure no MongoDB operators in address
      if (!isValidMongoQuery(parsedAddress)) {
        return res.status(400).json({
          success: false,
          message: "Invalid address data - operators not allowed",
        });
      }

      updateData.address = parsedAddress;
    }

    // Handle avatar upload
    if (req.file) {
      // Delete old avatar if exists (normalize leading slash)
      if (req.user.avatar) {
        const avatarRel = req.user.avatar.startsWith("/")
          ? req.user.avatar.slice(1)
          : req.user.avatar;
        const oldPath = path.join(__dirname, "..", avatarRel);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.avatar = `/uploads/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true,
      runValidators: true,
    });

    logger.info("Profile updated successfully", { userId: req.user._id });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    logger.error("Profile update error", {
      error: error.message,
      userId: req.user?._id,
    });
    next(error);
  }
};

// @desc    Get user orders
// @route   GET /api/users/orders
// @access  Private
const getUserOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const query = { userId: req.user._id };
    if (status && status !== "all") {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .populate("items.productId", "name image price")
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        orders,
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/users/admin/all
// @access  Private (admin, manager)
const getAllUsers = async (req, res, next) => {
  try {
    const { role, excludeRole, page = 1, limit = 20, q } = req.query;

    const query = {};
    if (role) {
      query.role = role;
    } else if (excludeRole) {
      // Exclude specific role (e.g., exclude "User" for admin accounts)
      query.role = { $ne: excludeRole };
    }

    if (q && q.trim()) {
      // Build safe regex query
      const safeRegex = buildSafeRegex(q);
      query.$or = [{ name: safeRegex }, { email: safeRegex }];
    }

    logger.info("getAllUsers query:", query);

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    logger.info(
      `getAllUsers returned ${users.length} users with roles:`,
      users.map((u) => u.role)
    );

    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user by ID (admin only)
// @route   GET /api/users/admin/:id
// @access  Private (admin, manager)
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role (admin only)
// @route   PUT /api/users/admin/:id/role
// @access  Private (admin)
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!role || !["User", "Staff", "Manager", "Admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent changing own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot change your own role",
      });
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();

    logger.info("User role updated", {
      adminId: req.user._id,
      adminEmail: req.user.email,
      targetUserId: user._id,
      targetUserEmail: user.email,
      oldRole,
      newRole: role,
    });

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  } catch (error) {
    logger.error("Role update error", {
      error: error.message,
      userId: req.params.id,
    });
    next(error);
  }
};

// @desc    Delete user (admin only)
// @route   DELETE /api/users/admin/:id
// @access  Private (admin)
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent deleting own account
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete your own account",
      });
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user status (admin only)
// @route   PUT /api/users/admin/:id/status
// @access  Private (admin)
const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status || !["active", "locked", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Prevent changing your own status (avoid locking yourself)
    if (user._id.toString() === req.user._id.toString()) {
      return res
        .status(400)
        .json({ success: false, message: "Cannot change your own status" });
    }

    const oldStatus = user.status;
    user.status = status;
    await user.save();

    logger.info("User status updated", {
      adminId: req.user._id,
      adminEmail: req.user.email,
      targetUserId: user._id,
      targetUserEmail: user.email,
      oldStatus,
      newStatus: status,
    });

    res.status(200).json({
      success: true,
      message: "User status updated successfully",
      data: user,
    });
  } catch (error) {
    logger.error("Status update error", {
      error: error.message,
      userId: req.params.id,
    });
    next(error);
  }
};
// @desc    Create customer account by Admin
// @route   POST /api/users/admin/create-customer
// @access  Private/Admin-Manager
const createCustomerAccount = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      address,
      city,
      district,
      ward,
      status,
      customerGroup,
      sendEmail,
    } = req.body;

    // 1. Validate required fields
    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng cung cấp đầy đủ thông tin: tên, email và số điện thoại",
      });
    }

    // 2. Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({
        success: false,
        message: "Email đã được sử dụng",
      });
    }

    // 3. Generate temporary password
    const tempPassword = Math.random().toString(36).slice(-8) + "Aa1!";

    // 4. Prepare address
    let parsedAddress = null;
    if (address || city || district || ward) {
      parsedAddress = {
        street: address || "",
        city: city || "",
        district: district || "",
        ward: ward || "",
      };
    }

    // 5. Create customer account
    const user = await User.create({
      name,
      email,
      password: tempPassword,
      phone,
      role: "User",
      status: status || "active",
      customerGroup: customerGroup || "standard",
      ...(parsedAddress ? { address: parsedAddress } : {}),
    });

    // 6. Send email notification if requested
    if (sendEmail) {
      try {
        // TODO: Implement email sending
        console.log(
          `Sending welcome email to ${email} with temp password: ${tempPassword}`
        );
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
      }
    }

    // 7. Return success response (don't include password in response)
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: "Tài khoản khách hàng đã được tạo thành công",
      data: userResponse,
      ...(sendEmail && { tempPassword }),
    });
  } catch (error) {
    next(error);
  }
};
// @desc    Create account (admin-managed)
// @route   POST /api/users/admin/create
// @access  Private/Admin
const createAdminAccount = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, permissions } = req.body;

    // 1. Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp tất cả thông tin bắt buộc",
      });
    }

    // 2. Validate password strength BEFORE any DB operations
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu phải có ít nhất 8 ký tự",
      });
    }

    // 3. Validate role
    const validRoles = ["User", "Staff", "Manager", "Admin"];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không hợp lệ",
      });
    }

    // 4. Check if user exists BEFORE create (return 409 Conflict)
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({
        success: false,
        message: "Email đã được sử dụng",
      });
    }

    // 5. Parse permissions if provided
    let parsedPermissions = {};
    if (permissions) {
      try {
        if (typeof permissions === "string") {
          parsedPermissions = JSON.parse(permissions);
        } else {
          parsedPermissions = permissions;
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Định dạng quyền hạn không hợp lệ",
        });
      }
    }

    // 6. Create user with specified role and permissions (all validation passed)
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: role || "Staff",
      permissions: parsedPermissions,
    });

    // 7. Handle avatar upload if present
    if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
      await user.save();
    }

    // 8. Return 201 Created with success response
    res.status(201).json({
      success: true,
      message: "Tạo tài khoản thành công",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user by Admin (basic fields + optional avatar)
// @route   PUT /api/users/admin/:id
// @access  Private/Admin
const updateUserByAdmin = async (req, res, next) => {
  try {
    const { name, email, phone, address, password, role } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Prevent changing own role via this endpoint
    if (role && user._id.toString() === req.user._id.toString()) {
      return res
        .status(400)
        .json({ success: false, message: "Cannot change your own role here" });
    }

    // ENHANCEMENT: Check for duplicate email if email is being changed
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: "Email is already in use by another account",
        });
      }
    }

    // Prepare update data
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone) updateData.phone = phone;
    if (role) updateData.role = role;

    if (address) {
      try {
        if (typeof address === "string") {
          try {
            updateData.address = JSON.parse(address);
          } catch {
            updateData.address = { street: address };
          }
        } else if (typeof address === "object") {
          updateData.address = address;
        }
      } catch {
        return res
          .status(400)
          .json({ success: false, message: "Invalid address format" });
      }
    }

    // Optional password change - validate strength BEFORE setting
    if (password) {
      const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(password)) {
        return res.status(400).json({
          success: false,
          message:
            "Password must contain at least 8 characters, including uppercase, lowercase, number, and special character",
        });
      }
      user.password = password; // will be hashed by pre-save hook
    }

    // Handle avatar upload
    if (req.file) {
      if (user.avatar) {
        const avatarRel = user.avatar.startsWith("/")
          ? user.avatar.slice(1)
          : user.avatar;
        const oldPath = path.join(__dirname, "..", avatarRel);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.avatar = `/uploads/${req.file.filename}`;
    }

    // Apply field updates
    if (Object.keys(updateData).length > 0) {
      Object.assign(user, updateData);
    }

    await user.save();

    const refreshed = await User.findById(user._id).select("-password");
    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: refreshed,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot password - Send reset email
// @route   POST /api/users/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide an email address",
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Don't reveal whether user exists (security best practice)
      return res.status(200).json({
        success: true,
        message:
          "If an account with that email exists, a password reset link has been sent.",
      });
    }

    // Generate reset token
    const resetToken = user.generateResetToken();
    await user.save({ validateBeforeSave: false });

    // Create reset URL
    const resetUrl = `${
      process.env.FRONTEND_URL || "http://localhost:3000"
    }/reset-password/${resetToken}`;

    try {
      // Send email
      await sendPasswordResetEmail(user.email, resetUrl);

      res.status(200).json({
        success: true,
        message:
          "Password reset email sent successfully. Please check your inbox.",
      });
    } catch (error) {
      // If email fails, clear reset token
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      logger.error("Error sending reset email:", error);
      return res.status(500).json({
        success: false,
        message: "Email could not be sent. Please try again later.",
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password
// @route   POST /api/users/reset-password/:token
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Please provide a new password",
      });
    }

    // Hash the token from URL to compare with database
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    // Find user with valid token and not expired
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpire");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    // SECURITY FIX: Clear token BEFORE saving to prevent reuse
    // This ensures token can only be used once
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    // Set new password (will be hashed by pre-save hook)
    user.password = password;
    await user.save();

    // Generate new auth token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message:
        "Password reset successful. You can now login with your new password.",
      token,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password (authenticated user)
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    // Get user with password field
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: ERROR_MESSAGES.USER_NOT_FOUND,
      });
    }

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Validate new password strength
    if (newPassword.length < 6) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    // Update password (will be hashed by pre-save middleware)
    user.password = newPassword;
    await user.save();

    logger.info("Password changed successfully", { userId: user._id });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    logger.error("Change password error", { error: error.message });
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  getUserOrders,
  getAllUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  updateUserStatus,
  createAdminAccount,
  createCustomerAccount,
  updateUserByAdmin,
  forgotPassword,
  resetPassword,
  changePassword,
};
