
const cloudinary = require('cloudinary').v2;
const Problem = require('../models/problem');
const SolutionVideo = require('../models/solutionVideo');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Generate Cloudinary upload signature
const generateUploadSignature = async (req, res) => {
  try {
    const { problemId } = req.params;
    const userId = req.result._id;

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({ error: 'Problem not found' });
    }

    const timestamp = Math.round(Date.now() / 1000);
    const publicId = `leetcode-solutions/${problemId}/${userId}_${timestamp}`;

    const uploadParams = {
      timestamp,
      public_id: publicId
    };

    const signature = cloudinary.utils.api_sign_request(
      uploadParams,
      process.env.CLOUDINARY_API_SECRET
    );

    return res.status(200).json({
      signature,
      timestamp,
      public_id: publicId,
      api_key: process.env.CLOUDINARY_API_KEY,
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      upload_url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload`
    });

  } catch (error) {
    console.error('Error generating upload signature:', error);

    return res.status(500).json({
      error: 'Failed to generate upload credentials'
    });
  }
};


// Save video metadata
const saveVideoMetadata = async (req, res) => {
  try {
    const { problemId, cloudinaryPublicId } = req.body;
    const userId = req.result._id;

    if (!problemId || !cloudinaryPublicId) {
      return res.status(400).json({
        error: 'Problem ID and Cloudinary public ID are required'
      });
    }

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({
        error: 'Problem not found'
      });
    }

    // Fetch actual video details from Cloudinary
    const cloudinaryResource = await cloudinary.api.resource(
      cloudinaryPublicId,
      { resource_type: 'video' }
    );

    if (!cloudinaryResource || !cloudinaryResource.secure_url) {
      return res.status(400).json({
        error: 'Video not found on Cloudinary'
      });
    }

    // Check whether a video already exists for this problem
    const existingVideo = await SolutionVideo.findOne({
      problemId,
      userId
    });

    if (existingVideo) {
      return res.status(409).json({
        error: 'A video already exists for this problem. Delete the existing video first.'
      });
    }

    // Generate JPG thumbnail from Cloudinary video
    const thumbnailUrl = cloudinary.url(cloudinaryResource.public_id, {
      resource_type: 'video',
      format: 'jpg',
      transformation: [
        { width: 400, height: 225, crop: 'fill' },
        { quality: 'auto' }
      ]
    });

    // Save verified Cloudinary metadata
    const videoSolution = await SolutionVideo.create({
      problemId,
      userId,
      cloudinaryPublicId,
      secureUrl: cloudinaryResource.secure_url,
      thumbnailUrl,
      duration: cloudinaryResource.duration || 0
    });

    return res.status(201).json({
      message: 'Video solution saved successfully',
      videoSolution: {
        id: videoSolution._id,
        secureUrl: videoSolution.secureUrl,
        thumbnailUrl: videoSolution.thumbnailUrl,
        duration: videoSolution.duration,
        uploadedAt: videoSolution.createdAt
      }
    });

  } catch (error) {
    console.error('Error saving video metadata:', error);

    if (error.http_code === 404) {
      return res.status(404).json({
        error: 'Video not found on Cloudinary'
      });
    }

    return res.status(500).json({
      error: 'Failed to save video metadata'
    });
  }
};


// Delete video
const deleteVideo = async (req, res) => {
  try {
    const { problemId } = req.params;
    const userId = req.result._id;

    const video = await SolutionVideo.findOneAndDelete({
      problemId,
      userId
    });

    if (!video) {
      return res.status(404).json({
        error: 'Video not found'
      });
    }

    await cloudinary.uploader.destroy(
      video.cloudinaryPublicId,
      {
        resource_type: 'video',
        invalidate: true
      }
    );

    return res.status(200).json({
      message: 'Video deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting video:', error);

    return res.status(500).json({
      error: 'Failed to delete video'
    });
  }
};


module.exports = {
  generateUploadSignature,
  saveVideoMetadata,
  deleteVideo
};

