import { BaseModel } from "../../../../shared/models/base-model";

export class FormHeaderViewAnswerAttachmentDetails extends BaseModel {
    formHeaderAnswerId: number;
    file: any;
    name: string;
    formHeaderSectionComponentId: number;
    originalFileName: string;
    fileName: string;
    fileType: string;
    FileExtension: string;
    FileLength: number;
}