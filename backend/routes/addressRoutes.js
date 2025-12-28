const express = require("express");
const router = express.Router();
const addressController = require("../controllers/addressController");
const { protect } = require("../middleware/auth");

// All routes require authentication
router.use(protect);

// Get all addresses
router.get("/", addressController.getAddresses);

// Create new address
router.post("/", addressController.createAddress);

// Update address
router.put("/:id", addressController.updateAddress);

// Delete address
router.delete("/:id", addressController.deleteAddress);

// Set default address
router.patch("/:id/default", addressController.setDefaultAddress);

module.exports = router;
