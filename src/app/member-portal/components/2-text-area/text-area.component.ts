import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder ,UntypedFormGroup } from '@angular/forms';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';

@Component({
    selector: 'text-area-directive',
    templateUrl: './text-area.component.html'
})

export class TextAreaComponent extends ComponentBase  implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
  
    constructor(public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        const answers = this.component.get('formHeaderViewAnswerDetails').value;
        const referenceValue = this.component.get('formStaticReferenceAnswer').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            this.component.get([this.controllerName]).patchValue(answers[0].answerValue);
        }
        else if (referenceValue){
            this.component.get([this.controllerName]).patchValue(referenceValue);
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
            const newAnswer = new FormHeaderViewAnswerDetails();
            newAnswer.answerValue = referenceValue;
            newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
            newAnswer.isActive = true;
            anwerDetails.push(newAnswer);
            this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
        }
    }

    onChange(value: string) {
        const answers = this.component.get('formHeaderViewAnswerDetails').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            answers[0].answerValue = value;
        } else {
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
            const newAnswer = new FormHeaderViewAnswerDetails();
            newAnswer.answerValue = value;
            newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
            newAnswer.isActive = true;
            anwerDetails.push(newAnswer);
            this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
}