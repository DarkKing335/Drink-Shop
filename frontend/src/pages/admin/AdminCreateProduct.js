import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { productsApi } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminCreateProduct = () => {
  const navigate = useNavigate();
  const contentRef = useFadeIn(0.6);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sku: "",
    barcode: "",
    price: "",
    cost: "",
    stockQuantity: "",
    trackInventory: true,
    category: "",
    status: "active",
    tags: "",
  });

  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      setToast({ type: "error", message: "Vui lòng nhập tên sản phẩm" });
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setToast({ type: "error", message: "Vui lòng nhập giá bán hợp lệ" });
      return;
    }

    if (!formData.category) {
      setToast({ type: "error", message: "Vui lòng chọn danh mục sản phẩm" });
      return;
    }

    try {
      setLoading(true);

      // Prepare form data for multipart upload
      const submitData = new FormData();

      // Add basic fields
      Object.keys(formData).forEach((key) => {
        if (key === "tags") {
          // Convert tags string to array
          const tagsArray = formData.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag);
          submitData.append(key, JSON.stringify(tagsArray));
        } else {
          submitData.append(key, formData[key]);
        }
      });

      // Add image if selected
      if (image) {
        submitData.append("image", image);
      }

      const response = await productsApi.createProduct(submitData);

      if (response.success) {
        setToast({ type: "success", message: "Tạo sản phẩm thành công!" });
        setTimeout(() => {
          navigate("/admin/products");
        }, 1500);
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể tạo sản phẩm",
        });
      }
    } catch (error) {
      console.error("Error creating product:", error);
      setToast({ type: "error", message: "Lỗi khi tạo sản phẩm" });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/admin/products");
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />
      <div className="flex flex-1 flex-col">
        <AdminHeader />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div ref={contentRef} className="mx-auto max-w-4xl">
            {/* Breadcrumb */}
            <div className="flex flex-wrap gap-2 mb-4">
              <Link
                to="/admin/products"
                className="text-gray-500 dark:text-gray-400 text-sm font-medium leading-normal hover:text-primary"
              >
                Sản phẩm
              </Link>
              <span className="text-gray-500 dark:text-gray-400 text-sm font-medium leading-normal">
                /
              </span>
              <span className="text-[#0e1b13] dark:text-white text-sm font-medium leading-normal">
                Thêm Sản Phẩm Mới
              </span>
            </div>

            {/* Header */}
            <div className="flex flex-wrap justify-between gap-4 items-start mb-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[#0e1b13] dark:text-white text-3xl font-bold leading-tight tracking-tight">
                  Thêm Sản Phẩm Mới
                </h1>
                <p className="text-gray-600 dark:text-gray-300 text-base font-normal leading-normal">
                  Điền thông tin chi tiết để tạo sản phẩm mới.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-gray-200 dark:bg-gray-700 text-[#0e1b13] dark:text-white gap-2 text-sm font-medium leading-normal min-w-0 px-4 hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  <span className="truncate">Hủy</span>
                </button>
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-primary text-[#0e1b13] gap-2 text-sm font-bold leading-normal tracking-[0.015em] min-w-0 px-5 hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {loading ? "hourglass_empty" : "save"}
                  </span>
                  <span className="truncate">
                    {loading ? "Đang lưu..." : "Lưu sản phẩm"}
                  </span>
                </button>
              </div>
            </div>

            {/* Form */}
            <div className="flex flex-col gap-6">
              {/* Basic Information */}
              <div className="bg-white dark:bg-[#1A2C21] rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-[#0e1b13] dark:text-white mb-4">
                  Thông tin cơ bản
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div className="md:col-span-2">
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="name"
                    >
                      Tên sản phẩm
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      placeholder="Ví dụ: Trà Sữa Trân Châu Đường Đen"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="description"
                    >
                      Mô tả sản phẩm
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      placeholder="Nhập mô tả chi tiết về sản phẩm..."
                      rows="4"
                      value={formData.description}
                      onChange={handleInputChange}
                      className="form-textarea w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="sku"
                    >
                      Mã SKU
                    </label>
                    <input
                      id="sku"
                      name="sku"
                      type="text"
                      placeholder="Ví dụ: TS-001"
                      value={formData.sku}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="barcode"
                    >
                      Mã vạch (Barcode)
                    </label>
                    <input
                      id="barcode"
                      name="barcode"
                      type="text"
                      placeholder="Nhập mã vạch nếu có"
                      value={formData.barcode}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Product Image */}
              <div className="bg-white dark:bg-[#1A2C21] rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-[#0e1b13] dark:text-white mb-4">
                  Hình ảnh sản phẩm
                </h2>
                <div className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="image-upload"
                  />
                  <label htmlFor="image-upload" className="cursor-pointer">
                    {imagePreview ? (
                      <div className="text-center">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="max-w-full max-h-48 mx-auto rounded-lg mb-4"
                        />
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Nhấn để thay đổi hình ảnh
                        </p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <span className="material-symbols-outlined text-4xl text-gray-400">
                          upload_file
                        </span>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-semibold">Nhấn để tải lên</span>{" "}
                          hoặc kéo và thả
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500">
                          SVG, PNG, JPG or GIF (MAX. 800x400px)
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Price & Inventory */}
              <div className="bg-white dark:bg-[#1A2C21] rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-[#0e1b13] dark:text-white mb-4">
                  Giá & Tồn kho
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="price"
                    >
                      Giá bán (VNĐ)
                    </label>
                    <input
                      id="price"
                      name="price"
                      type="number"
                      placeholder="0"
                      value={formData.price}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="cost"
                    >
                      Giá vốn (VNĐ)
                    </label>
                    <input
                      id="cost"
                      name="cost"
                      type="number"
                      placeholder="0"
                      value={formData.cost}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="stockQuantity"
                    >
                      Số lượng tồn kho
                    </label>
                    <input
                      id="stockQuantity"
                      name="stockQuantity"
                      type="number"
                      placeholder="0"
                      value={formData.stockQuantity}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center">
                      <input
                        id="trackInventory"
                        name="trackInventory"
                        type="checkbox"
                        checked={formData.trackInventory}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary dark:focus:ring-primary dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                      />
                      <label
                        className="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300"
                        htmlFor="trackInventory"
                      >
                        Theo dõi tồn kho
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Category & Display */}
              <div className="bg-white dark:bg-[#1A2C21] rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-[#0e1b13] dark:text-white mb-4">
                  Phân loại & Hiển thị
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="category"
                    >
                      Danh mục sản phẩm
                    </label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="form-select w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    >
                      <option value="">Chọn danh mục</option>
                      <option value="Trà Sữa">Trà Sữa</option>
                      <option value="Cà Phê">Cà Phê</option>
                      <option value="Nước Ép">Nước Ép</option>
                      <option value="Sinh Tố">Sinh Tố</option>
                      <option value="Trà">Trà</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="status"
                    >
                      Trạng thái
                    </label>
                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="form-select w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    >
                      <option value="active">Hiển thị</option>
                      <option value="inactive">Ẩn</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="tags"
                    >
                      Tags (Từ khóa)
                    </label>
                    <input
                      id="tags"
                      name="tags"
                      type="text"
                      placeholder="Ví dụ: trà sữa, trân châu, best-seller"
                      value={formData.tags}
                      onChange={handleInputChange}
                      className="form-input w-full rounded-lg text-[#0e1b13] dark:text-gray-200 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#112117] placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-gray-200 dark:bg-gray-700 text-[#0e1b13] dark:text-white gap-2 text-sm font-medium leading-normal min-w-0 px-4 hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  <span className="truncate">Hủy</span>
                </button>
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-primary text-[#0e1b13] gap-2 text-sm font-bold leading-normal tracking-[0.015em] min-w-0 px-5 hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {loading ? "hourglass_empty" : "save"}
                  </span>
                  <span className="truncate">
                    {loading ? "Đang lưu..." : "Lưu sản phẩm"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Toast Notifications */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default AdminCreateProduct;
