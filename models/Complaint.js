const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        required: true,
        enum: ['Water Leakage', 'Electricity Problem', 'Broken Furniture', 'Internet Issue', 'Cleanliness Issue', 'Other']
    },
    description: {
        type: String,
        required: true
    },
    image: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Resolved'],
        default: 'Pending'
    }
}, { timestamps: true });

module.exports = mongoose.model('Complaint', ComplaintSchema);
