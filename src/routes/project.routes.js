import { Router } from "express";
import { 
    getProjects,
    getProjectsById,
    createProject,
    updateProject,
    deleteProject,
    addMembersToProject,
    getProjectMembers,
    updateMemberRole,
    deleteMember
} from "../controllers/project.controllers.js";
import {
    getTasks,
    createTask,
    getTasksById,
    updateTask,
    deleteTask,
    createSubTask,
    updateSubTask,
    deleteSubTask
} from "../controllers/task.controllers.js";
import {
    getProjectNotes,
    createProjectNote,
    deleteProjectNote,
    updateProjectNote
} from "../controllers/note.controllers.js";
import { verifyJWT, validateProjectPermission } from "../middlewares/auth.middleware.js";
import { addMemberToProjectValidator, createProjectValidator } from "../validators/index.js";
import { validate } from "../middlewares/validator.middleware.js";
import { availableUserRoles, UserRolesEnum } from "../utils/constants.js";
import {upload} from "../middlewares/multer.middleware.js";

const router = Router();
router.use(verifyJWT)

// Project Routes
router
    .route("/")
    .get(getProjects)
    .post(createProjectValidator(), validate, createProject)

router
    .route("/:projectId")
    .get(validateProjectPermission(availableUserRoles), getProjectsById)
    .put(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        createProjectValidator(),
        validate,
        updateProject
    )
    .delete(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        deleteProject
    )

router
    .route("/:projectId/members")
    .get(getProjectMembers)
    .post(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        addMemberToProjectValidator(),
        validate,
        addMembersToProject
    )

router
    .route("/:projectId/members/:userId")
    .put(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        updateMemberRole
    )
    .delete(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        deleteMember
    )

// Project Notes Routes
router
    .route("/:projectId/notes")
    .get(getProjectNotes)
    .post(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        createProjectNote
    )

router
    .route("/:projectId/notes/:noteId")
    .put(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        updateProjectNote
    )
    .delete(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        deleteProjectNote
    )

// Task Routes
router
    .route("/:projectId/tasks")
    .get(getTasks)
    .post(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        upload.array("attachments"),
        createTask
    )

router
    .route("/:projectId/tasks/:taskId")
    .get(validateProjectPermission(availableUserRoles), getTasksById)
    .put(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        upload.array("attachments"),
        updateTask
    )
    .delete(
        validateProjectPermission([UserRolesEnum.ADMIN]),
        deleteTask
    )

router
    .route("/:projectId/tasks/:taskId/subtasks")
    .post(createSubTask)

router
    .route("/:projectId/tasks/:taskId/subtasks/:subtaskId")
    .put(updateSubTask)
    .delete(deleteSubTask)

export default router