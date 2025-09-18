import { FormAnswer } from './form-answer';

export class FormComponent {
    sectionComponentId: number;
    question: string;
    formHeaderId: number;
    //sectionId: number;
    //sectionName: string;
    componentTypeId: number;
    optionDetails: Array<FormAnswer>;
}