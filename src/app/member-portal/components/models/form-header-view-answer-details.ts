import { BaseModel } from "../../../../shared/models/base-model";

export class FormHeaderViewAnswerDetails extends BaseModel {
    formHeaderAnswerId: number;
    formHeaderSectionId: number;
    formHeaderSectionComponentId: number;
    formHeaderSectionComponentOptionId: number;
    answerValue: string;
}