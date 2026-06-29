import { User } from "../models/user.models.js"
import { Project } from "../models/project.models.js"
import { ProjectMember } from "../models/projectmember.models.js"
import { ApiResponse } from "../utils/api-response.js"
import { ApiError } from "../utils/api-error.js"
import { asyncHandler } from "../utils/async-handler.js"
import {availableUserRoles, UserRolesEnum} from "../utils/constants.js"
import {notifyNewMemberMailgenContent, notifyMemberRemovedMailgenContent, notifyMemberRoleUpdatedMailgenContent, sendEmail} from "../utils/mail.js"
import mongoose from "mongoose"


const getProjects = asyncHandler(async (req, res) => {
    const projects = await ProjectMember.aggregate(
        [
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user._id),
                },
            },
            {
                $lookup: {
                    from: "projects",
                    localField: "project",
                    foreignField: "_id",
                    as: "projects",
                    pipeline: [
                        {
                            $lookup: {
                                from: "projectmembers",
                                localField: "_id",
                                foreignField: "project",
                                as: "projectmembers",
                            }
                        },
                        {
                            $addFields: {
                                members: {
                                    $size: "$projectmembers"
                                }
                            }
                        }
                    ]
                }
            },
            {
                $unwind: "$projects"
            },
            {
                $project: {
                    project: {
                        _id: "$projects._id",
                        name: "$projects.name",
                        description: "$projects.description",
                        members: "$projects.members",
                        createdAt: "$projects.createdAt",
                        createdBy: "$projects.createdBy"
                    },
                    role: 1,
                    _id: 0
                }
            }
        ]
    )

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                projects,
                "Projects fetched successfully"
            )
        )
})

const getProjectsById = asyncHandler(async (req, res) => {
    const {projectId} = req.params
    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                project,
                "Project fetched successfully"
            )
        )
})

const createProject = asyncHandler(async (req, res) => {
    const {name, description} = req.body

    const project = await Project.create({
        name,
        description,
        createdBy: new mongoose.Types.ObjectId(req.user._id)
    })

    await ProjectMember.create({
        user: new mongoose.Types.ObjectId(req.user._id),
        project: new mongoose.Types.ObjectId(project._id),
        role: UserRolesEnum.ADMIN
    })

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                project,
                "Project created successfully"
            )
        )
})

const updateProject = asyncHandler(async (req, res) => {
    const {name, description} = req.body
    const {projectId} = req.params

    const project = await Project.findByIdAndUpdate(
        projectId,
        {
            name,
            description
        },
        {new: true}
    )

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,   
                project,
                "Project updated successfully"
            )
        )
})

const deleteProject = asyncHandler(async (req, res) => {
    const {projectId} = req.params

    const project = await Project.findByIdAndDelete(projectId)
    const projectMembers = await ProjectMember.deleteMany({project: projectId})

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,   
                project,
                "Project deleted successfully"
            )
        )
})

const addMembersToProject = asyncHandler(async (req, res) => {
    const {email, role} = req.body
    const {projectId} = req.params

    const user = await User.findOne({email})

    if(!user){
        throw new ApiError(404, "User not found")
    }

    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    await ProjectMember.findOneAndUpdate(
        {
            user: new mongoose.Types.ObjectId(user._id),
            project: new mongoose.Types.ObjectId(projectId)
        },
        {
            user: new mongoose.Types.ObjectId(user._id),
            project: new mongoose.Types.ObjectId(projectId),
            role: role
        },
        {
            new: true,
            upsert: true
        }
    )

    await sendEmail({
        email: user.email,
        subject: "You have been added to a project",
        mailgenContent: notifyNewMemberMailgenContent(
            user.username,
            project.name,
            role
        )
    })

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,   
                {email: user.email, role},
                "Member added/updated successfully"
            )
        )
})

const getProjectMembers = asyncHandler(async (req, res) => {
    const {projectId} = req.params
    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    const projectMembers = await ProjectMember.aggregate([
        {
            $match: {
                project: new mongoose.Types.ObjectId(projectId)
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "user",
                foreignField: "_id",
                as: "user",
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
                user: {
                    $arrayElemAt: ["$user", 0]
                }
            }
        },
        {
            $project: {
                project: 1,
                user: 1,
                role: 1,
                createdAt: 1,
                updatedAt: 1
            }
        }
    ]);

    return res
        .status(200)   
        .json(
            new ApiResponse(
                200,   
                projectMembers,
                "Project members fetched successfully"
            )
        )
})

const updateMemberRole = asyncHandler(async (req, res) => {
    const {projectId, userId} = req.params
    const {newRole} = req.body

    if(!availableUserRoles.includes(newRole)){
        throw new ApiError(400, "Invalid role")
    }

    let projectMember = await ProjectMember.findOne({
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(userId)
    })

    if(!projectMember){
        throw new ApiError(404, "Project member not found")
    }

    projectMember = await ProjectMember.findByIdAndUpdate(
        projectMember._id,
        {
            role: newRole
        },
        {new: true}
    )

    if(!projectMember){
        throw new ApiError(404, "Project member not found")
    }

    const user = await User.findById(userId)
    const project = await Project.findById(projectId)

    await sendEmail({
        email: user.email,
        subject: "Your role in a project has been updated",
        mailgenContent: notifyMemberRoleUpdatedMailgenContent(
            user.username,
            project.name,
            newRole
        )
    })  

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                projectMember,
                "Member role updated successfully"
            )
        )
})

const deleteMember = asyncHandler(async (req, res) => {
    const {projectId, userId} = req.params

    let projectMember = await ProjectMember.findOne({
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(userId)
    })

    if(!projectMember){
        throw new ApiError(404, "Project member not found")
    }

    projectMember = await ProjectMember.findByIdAndDelete(
        projectMember._id
    )

    if(!projectMember){
        throw new ApiError(404, "Project member not found")
    }

    const user = await User.findById(userId)
    const project = await Project.findById(projectId)

    await sendEmail({
        email: user.email,
        subject: "You have been removed from a project",
        mailgenContent: notifyMemberRemovedMailgenContent(
            user.username,
            project.name
        )
    })

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                projectMember,
                "Member deleted successfully"
            )
        )
})


export {
    getProjects,
    getProjectsById,
    createProject,
    updateProject,
    deleteProject,
    addMembersToProject,
    getProjectMembers,
    updateMemberRole,
    deleteMember
}