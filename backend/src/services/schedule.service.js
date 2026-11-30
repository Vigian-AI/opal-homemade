import * as repo from "../repositories/schedule.repository.js";

export const listAvailable = () => repo.listAvailable();
export const listAll = () => repo.listAll();
export const create = (data) => repo.createSchedule(data);
export const setActive = (id, isActive) => repo.setScheduleActive(id, isActive);
export const remove = (id) => repo.deleteSchedule(id);