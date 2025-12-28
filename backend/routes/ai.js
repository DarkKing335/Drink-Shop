const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');

// =============================================================================
// PUBLIC AI ENDPOINTS (Require Authentication)
// =============================================================================

/**
 * @route   POST /api/ai/chat-smart
 * @desc    Smart chat with automatic tool detection (Vietnamese-friendly)
 * @access  Private
 */
router.post('/chat-smart', protect, aiController.chatSmart);

/**
 * @route   POST /api/ai/chat
 * @desc    Simple chat without agent tool use
 * @access  Private
 */
router.post('/chat', protect, aiController.chat);

/**
 * @route   POST /api/ai/chat-agent
 * @desc    Chat with agent reasoning and tool use
 * @access  Private
 */
router.post('/chat-agent', protect, aiController.chatWithAgent);

/**
 * @route   POST /api/ai/tool-execute
 * @desc    Directly execute a specific tool
 * @access  Private
 */
router.post('/tool-execute', protect, aiController.executeTool);

/**
 * @route   POST /api/ai/recommend
 * @desc    Get product recommendations
 * @access  Private
 */
router.post('/recommend', protect, aiController.getRecommendations);

/**
 * @route   POST /api/ai/summarize
 * @desc    Get product summary
 * @access  Private
 */
router.post('/summarize', protect, aiController.summarizeProduct);

/**
 * @route   GET /api/ai/status
 * @desc    Get AI system status
 * @access  Public
 */
router.get('/status', aiController.getStatus);

/**
 * @route   GET /api/ai/tools
 * @desc    Get available agent tools
 * @access  Public
 */
router.get('/tools', aiController.getTools);

/**
 * @route   GET /api/ai/providers
 * @desc    Get available AI providers and their status
 * @access  Public
 */
router.get('/providers', aiController.getProviders);

// =============================================================================
// ADMIN-ONLY AI MANAGEMENT ENDPOINTS
// =============================================================================

/**
 * @route   POST /api/ai/initialize
 * @desc    Initialize AI system
 * @access  Private/Admin
 */
router.post('/initialize', protect, authorize('admin'), aiController.initialize);

/**
 * @route   POST /api/ai/refresh-index
 * @desc    Refresh vector index
 * @access  Private/Admin
 */
router.post('/refresh-index', protect, authorize('admin'), aiController.refreshIndex);

/**
 * @route   GET /api/ai/config
 * @desc    Get AI configuration
 * @access  Private/Admin
 */
router.get('/config', protect, authorize('admin'), aiController.getConfig);

/**
 * @route   PUT /api/ai/config
 * @desc    Update AI configuration
 * @access  Private/Admin
 */
router.put('/config', protect, authorize('admin'), aiController.updateConfig);

/**
 * @route   PUT /api/ai/provider
 * @desc    Switch to a different AI provider
 * @access  Private/Admin
 */
router.put('/provider', protect, authorize('admin'), aiController.switchProvider);

/**
 * @route   GET /api/ai/customer-profile/:userId
 * @desc    Get customer profile and learned preferences
 * @access  Private/Admin/Manager
 */
router.get('/customer-profile/:userId', protect, authorize('admin', 'manager'), aiController.getCustomerProfile);

/**
 * @route   GET /api/ai/products-knowledge
 * @desc    Get AI's knowledge of all products and categories
 * @access  Private/Admin
 */
router.get('/products-knowledge', protect, authorize('admin'), aiController.getProductsKnowledge);

module.exports = router;
