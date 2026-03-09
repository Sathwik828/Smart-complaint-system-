const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Complaint = require('../models/Complaint');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Setup Multer for image upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)); // Appending extension
    }
});
const upload = multer({ storage: storage });

// @route   POST api/complaints
// @desc    Submit a complaint
router.post('/', [auth, upload.single('image')], async (req, res) => {
    try {
        const { category, description } = req.body;
        
        const newComplaint = new Complaint({
            user_id: req.user.id,
            category,
            description,
            image: req.file ? `/uploads/${req.file.filename}` : null
        });

        const complaint = await newComplaint.save();
        res.json(complaint);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/complaints/my
// @desc    Get user complaints
router.get('/my', auth, async (req, res) => {
    try {
        const complaints = await Complaint.find({ user_id: req.user.id }).sort({ createdAt: -1 });
        res.json(complaints);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Admin Routes below

// Middleware to check if admin
const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({ msg: 'Access denied. Admin only.' });
    }
};

// @route   GET api/complaints/all
// @desc    Get all complaints (Admin)
router.get('/all', [auth, isAdmin], async (req, res) => {
    try {
        const complaints = await Complaint.find().sort({ createdAt: -1 }).populate('user_id', ['name', 'email', 'phone']);
        res.json(complaints);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/complaints/:id/status
// @desc    Update complaint status (Admin)
router.put('/:id/status', [auth, isAdmin], async (req, res) => {
    try {
        const { status } = req.body;
        
        // Ensure valid status
        if (!['Pending', 'In Progress', 'Resolved'].includes(status)) {
             return res.status(400).json({ msg: 'Invalid status' });
        }

        let complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ msg: 'Complaint not found' });

        complaint.status = status;
        await complaint.save();

        res.json(complaint);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   DELETE api/complaints/:id
// @desc    Delete fake complaint (Admin)
router.delete('/:id', [auth, isAdmin], async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ msg: 'Complaint not found' });

        await complaint.deleteOne();
        res.json({ msg: 'Complaint removed' });
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
             return res.status(404).json({ msg: 'Complaint not found' });
        }
        res.status(500).send('Server Error');
    }
});

module.exports = router;
