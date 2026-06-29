import {Project} from "../models/project.models.js"
import {ProjectNote} from "../models/note.models.js"
import {ApiResponse} from "../utils/api-response.js"
import {ApiError} from "../utils/api-error.js"
import {asyncHandler} from "../utils/async-handler.js"

const getProjectNotes = asyncHandler(async (req, res) => {
    const {projectId} = req.params
    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const notes = await ProjectNote.find({
        project: projectId
    }).populate("createdBy", "username fullName");

    return res
        .status(200)
        .json(
            new ApiResponse(200, notes, "Project notes fetched successfully")
        )
})

const createProjectNote = asyncHandler(async (req, res) => {
    const {projectId} = req.params
    const {content} = req.body

    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const note = new ProjectNote({
        content,
        project: projectId,
        createdBy: req.user._id
    })

    await note.save()

    return res
        .status(201)
        .json(
            new ApiResponse(201, note, "Project note created successfully")
        )
})

const deleteProjectNote = asyncHandler(async (req, res) => {
    const {projectId, noteId} = req.params
    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const note = await ProjectNote.findByIdAndDelete(noteId)

    if (!note) {
        throw new ApiError(404, "Note not found")
    }   

    return res
        .status(200)
        .json(
            new ApiResponse(200, null, "Project note deleted successfully")
        )
})

const updateProjectNote = asyncHandler(async (req, res) => {
    const {projectId, noteId} = req.params
    const {content} = req.body

    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const note = await ProjectNote.findById(noteId)

    if (!note) {
        throw new ApiError(404, "Note not found")
    }

    note.content = content
    await note.save()

    return res
        .status(200)
        .json(
            new ApiResponse(200, note, "Project note updated successfully")
        )
})

export {
    getProjectNotes,
    createProjectNote,
    deleteProjectNote,
    updateProjectNote
}

