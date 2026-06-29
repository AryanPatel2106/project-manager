import { User } from "../models/user.models.js"
import { Project } from "../models/project.models.js"
import { Task } from "../models/task.models.js"
import { Subtask } from "../models/subtask.models.js"
import { ApiResponse } from "../utils/api-response.js"
import { ApiError } from "../utils/api-error.js"
import { asyncHandler } from "../utils/async-handler.js"
import {availableUserRoles, UserRolesEnum} from "../utils/constants.js"
import {notifyNewMemberMailgenContent, notifyMemberRemovedMailgenContent, notifyMemberRoleUpdatedMailgenContent, sendEmail} from "../utils/mail.js"
import { uploadToS3, deleteFromS3 } from "../utils/s3.js"
import mongoose from "mongoose"

const getTasks = asyncHandler(async (req, res) => {
    const {projectId} = req.params
    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const tasks = await Task.find({
        project: new mongoose.Types.ObjectId(projectId)
    }).populate("assignedTo", "username fullName");

    return res
        .status(200)
        .json(
            new ApiResponse(200, tasks, "Tasks fetched successfully")
        )
})

const createTask = asyncHandler(async (req, res) => {
    const {title, description, assignedToEmail, status} = req.body
    const {projectId} = req.params

    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const assignedTo = assignedToEmail ? await User.findOne({email: assignedToEmail}) : null

    if (assignedToEmail && !assignedTo) {
        throw new ApiError(404, "Assigned user not found")
    }

    const files = req.files || []
    const attachments = []

    for (const file of files) {
        const { url, key } = await uploadToS3(file.buffer, file.originalname, file.mimetype)
    
        attachments.push({
            name: file.originalname,
            url: url,
            s3Key: key,
            size: file.size,
            mimetype: file.mimetype
        })
    }

    const task = await Task.create({
        title,
        description,
        project: new mongoose.Types.ObjectId(projectId),
        assignedTo: assignedTo ? new mongoose.Types.ObjectId(assignedTo) : undefined,
        status: status || "todo",
        assignedBy: req.user._id,
        attachments
    })

    return res
        .status(201)
        .json(
            new ApiResponse(201, task, "Task created successfully")
        )
})

const getTasksById = asyncHandler(async (req, res) => {
    const {taskId} = req.params
    const task = await Task.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(taskId)
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "assignedTo",
                foreignField: "_id",
                as: "assignedTo",
                pipeline: [
                    {
                        _id: 1,
                        username: 1,
                        fullName: 1
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "subtasks",
                localField: "_id",
                foreignField: "task",
                as: "subtasks",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "createdBy",
                            foreignField: "_id",
                            as: "createdBy",
                            pipeline: [
                                {
                                    $project: {
                                        _id: 1,
                                        username: 1,
                                        fullName: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            createdBy: {
                                $arrayElemAt: ["$createdBy", 0]
                            }
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                assignedTo: {
                    $arrayElemAt: ["$assignedTo", 0]
                }
            }
        }
    ])

    if(!task || task.length === 0) {
        throw new ApiError(404, "Task not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, task[0], "Task fetched successfully")
        )
})

const updateTask = asyncHandler(async (req, res) => {
    const {taskId} = req.params
    const {title, description, assignedTo, status} = req.body

    const files = req.files || []
    const attachments = []

    const task = await Task.findById(taskId)

    if(!task) {
        throw new ApiError(404, "Task not found")
    }

    for (const file of files) {
        const { url, key } = await uploadToS3(file.buffer, file.originalname, file.mimetype)
    
        attachments.push({
            name: file.originalname,
            url: url,
            s3Key: key,
            size: file.size,
            mimetype: file.mimetype
        })
    }

    if(title !== undefined) {
        task.title = title
    }
    if(description !== undefined) {
        task.description = description
    }
    if(assignedTo !== undefined) {
        task.assignedTo = assignedTo ? new mongoose.Types.ObjectId(assignedTo) : undefined
    }
    if(status !== undefined) {
        task.status = status
    }

    if(attachments.length > 0) {
        task.attachments.push(...attachments)
    }

    await task.save()

    return res
        .status(200)
        .json(
            new ApiResponse(200, task, "Task updated successfully")
        )
})

const deleteTask = asyncHandler(async (req, res) => {
    const {taskId} = req.params
    const task = await Task.findByIdAndDelete(taskId)

    if(!task) {
        throw new ApiError(404, "Task not found")
    }

    for (const attachment of task.attachments) {
        try {
            await deleteFromS3(attachment.s3Key)
        } catch (error) {
            console.error(`Failed to delete attachment ${attachment.name} from S3:`, error)
        }
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, task, "Task deleted successfully")
        )
})

const createSubTask = asyncHandler(async (req, res) => {
    const {taskId} = req.params
    const {title} = req.body

    const task = await Task.findById(taskId)

    if(!task) {
        throw new ApiError(404, "Task not found")
    }

    const allowedUser = await task.assignedTo.equals(req.user._id)

    if(!allowedUser) {
        throw new ApiError(403, "You are not the owner of this task")
    }

    const subtask = await Subtask.create({
        title,
        task: new mongoose.Types.ObjectId(taskId),
        createdBy: req.user._id
    })

    if(!subtask) {
        throw new ApiError(500, "Failed to create subtask")
    }

    return res
        .status(201)
        .json(
            new ApiResponse(201, subtask, "Subtask created successfully")
        )

})

const updateSubTask = asyncHandler(async (req, res) => {
    const {taskId, subtaskId} = req.params
    const {title, isCompleted} = req.body

    const task = await Task.findById(taskId)   
    const subtask = await Subtask.findById(subtaskId)

    if(!task) {
        throw new ApiError(404, "Task not found")
    }
    if(!subtask) {
        throw new ApiError(404, "Subtask not found")
    }

    const allowedUser = await task.assignedTo.equals(req.user._id)

    if(!allowedUser) {
        throw new ApiError(403, "You are not the owner of this task")
    }

    if(title !== undefined) {
        subtask.title = title
    }

    if(isCompleted !== undefined) {
        subtask.isCompleted = isCompleted
    }

    await subtask.save()

    return res
        .status(200)
        .json(
            new ApiResponse(200, subtask, "Subtask updated successfully")
        )
})

const deleteSubTask = asyncHandler(async (req, res) => {
    const {subtaskId} = req.params

    const subtask = await Subtask.findByIdAndDelete(subtaskId)

    if(!subtask) {
        throw new ApiError(404, "Subtask not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, subtask, "Subtask deleted successfully")
        )
})

export {
    getTasks,
    createTask,
    getTasksById,
    updateTask,
    deleteTask,
    createSubTask,
    updateSubTask,
    deleteSubTask
}

