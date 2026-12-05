// Must match RESOURCE_TYPES in src/data/resources.js (front end).
export const RESOURCE_TYPES = ['guide', 'template', 'form', 'link'];

// 'Common' or a course code like 'ICS 553'
export const COURSE_PATTERN = /^(Common|[A-Z]{2,4} \d{3})$/;

// A website (https://...) or a file in the front end's public/resources/ folder
export const RESOURCE_URL_PATTERN = /^(https?:\/\/\S+\.\S+|\/(resources|uploads)\/\S+)$/;


export const UPLOAD_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB