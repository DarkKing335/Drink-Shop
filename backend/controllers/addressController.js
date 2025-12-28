const Address = require("../models/Address");
const logger = require("../utils/logger");

const addressController = {
  // Get all addresses for a user
  getAddresses: async (req, res) => {
    try {
      const addresses = await Address.find({ user: req.user.id }).sort({
        isDefault: -1,
        createdAt: -1,
      });

      res.json({
        success: true,
        data: addresses,
      });
    } catch (error) {
      logger.error("Get addresses error:", error);
      res.status(500).json({
        success: false,
        message: "Không thể tải danh sách địa chỉ",
      });
    }
  },

  // Create new address
  createAddress: async (req, res) => {
    try {
      const { label, name, phone, street, ward, district, city, isDefault } =
        req.body;

      // Validation
      if (!label || !name || !phone || !street || !district || !city) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng điền đầy đủ thông tin",
        });
      }

      // If setting as default, unset other defaults
      if (isDefault) {
        await Address.updateMany({ user: req.user.id }, { isDefault: false });
      }

      const address = new Address({
        user: req.user.id,
        label,
        name,
        phone,
        street,
        ward,
        district,
        city,
        isDefault: isDefault || false,
      });

      await address.save();

      res.status(201).json({
        success: true,
        message: "Thêm địa chỉ thành công",
        data: address,
      });
    } catch (error) {
      logger.error("Create address error:", error);
      res.status(500).json({
        success: false,
        message: "Không thể thêm địa chỉ",
      });
    }
  },

  // Update address
  updateAddress: async (req, res) => {
    try {
      const { id } = req.params;
      const { label, name, phone, street, ward, district, city, isDefault } =
        req.body;

      // Validation
      if (!label || !name || !phone || !street || !district || !city) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng điền đầy đủ thông tin",
        });
      }

      const address = await Address.findOne({
        _id: id,
        user: req.user.id,
      });

      if (!address) {
        return res.status(404).json({
          success: false,
          message: "Địa chỉ không tồn tại",
        });
      }

      // If setting as default, unset other defaults
      if (isDefault) {
        await Address.updateMany(
          { user: req.user.id, _id: { $ne: id } },
          { isDefault: false }
        );
      }

      address.label = label;
      address.name = name;
      address.phone = phone;
      address.street = street;
      address.ward = ward;
      address.district = district;
      address.city = city;
      address.isDefault = isDefault || false;

      await address.save();

      res.json({
        success: true,
        message: "Cập nhật địa chỉ thành công",
        data: address,
      });
    } catch (error) {
      logger.error("Update address error:", error);
      res.status(500).json({
        success: false,
        message: "Không thể cập nhật địa chỉ",
      });
    }
  },

  // Delete address
  deleteAddress: async (req, res) => {
    try {
      const { id } = req.params;

      const address = await Address.findOneAndDelete({
        _id: id,
        user: req.user.id,
      });

      if (!address) {
        return res.status(404).json({
          success: false,
          message: "Địa chỉ không tồn tại",
        });
      }

      res.json({
        success: true,
        message: "Xóa địa chỉ thành công",
      });
    } catch (error) {
      logger.error("Delete address error:", error);
      res.status(500).json({
        success: false,
        message: "Không thể xóa địa chỉ",
      });
    }
  },

  // Set default address
  setDefaultAddress: async (req, res) => {
    try {
      const { id } = req.params;

      // Unset all defaults for user
      await Address.updateMany({ user: req.user.id }, { isDefault: false });

      // Set this one as default
      const address = await Address.findOneAndUpdate(
        { _id: id, user: req.user.id },
        { isDefault: true },
        { new: true }
      );

      if (!address) {
        return res.status(404).json({
          success: false,
          message: "Địa chỉ không tồn tại",
        });
      }

      res.json({
        success: true,
        message: "Đặt địa chỉ mặc định thành công",
        data: address,
      });
    } catch (error) {
      logger.error("Set default address error:", error);
      res.status(500).json({
        success: false,
        message: "Không thể đặt địa chỉ mặc định",
      });
    }
  },
};

module.exports = addressController;
