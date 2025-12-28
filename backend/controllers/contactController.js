const { validationResult } = require("express-validator");
const ContactMessage = require("../models/ContactMessage");

// @desc    Submit contact message
// @route   POST /api/contact
// @access  Public
const submitContact = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ success: false, message: errors.array()[0].msg });
    }

    const { name, email, subject, message } = req.body;

    // Persist message in DB
    await ContactMessage.create({ name, email, subject, message });

    res.status(200).json({
      success: true,
      message: "Contact message received. We'll get back to you soon!",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitContact };
// @desc    Get contact messages (admin)
// @route   GET /api/contact/admin
// @access  Private (admin, manager)
const listContacts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, q, status } = req.query;
    const query = {};
    if (status) query.status = status;
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { subject: { $regex: q, $options: "i" } },
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      ContactMessage.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ContactMessage.countDocuments(query),
    ]);
    res.status(200).json({
      success: true,
      data: items,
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

// @desc    Update contact message status (admin)
// @route   PUT /api/contact/:id/status
// @access  Private (admin)
const updateContactStatus = async (req, res, next) => {
  try {
    const createLogger = require("../utils/logger");
    const logger = createLogger("ContactController");

    const { status } = req.body;
    if (!status || !["new", "in_progress", "resolved"].includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    }
    const item = await ContactMessage.findById(req.params.id);
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Message not found" });
    
    const oldStatus = item.status;
    item.status = status;
    await item.save();

    logger.info("Contact message status updated", {
      messageId: req.params.id,
      oldStatus,
      newStatus: status,
      admin: req.user?.email,
    });

    res
      .status(200)
      .json({ success: true, message: "Status updated", data: item });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitContact, listContacts, updateContactStatus };
