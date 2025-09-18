import { DatePipe } from '@angular/common';
import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { Configuration } from '../../../../shared/utilities/configuration';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';
import { Constants } from '../../../../shared/constants/constant'

@Component({
    selector: 'date-picker-directive',
    templateUrl: './date-picker.component.html'
})

export class DatePickerComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;

    constructor(public configService: Configuration, public datepipe: DatePipe, public fb: UntypedFormBuilder) { super(fb) }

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
            const date = new Date(answers[0].answerValue);
            this.component.get([this.controllerName]).patchValue(date);
        }
        else if (referenceValue) {
            this.component.get([this.controllerName]).patchValue(new Date(referenceValue));
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
            const newAnswer = new FormHeaderViewAnswerDetails();
            newAnswer.answerValue = this.datepipe.transform(referenceValue, Constants.DATE_FMT_DATE_PLICKER_COMPONENT);;
            newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
            newAnswer.isActive = true;
            anwerDetails.push(newAnswer);
            this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
        }
    }

    onChange(value: Date) {
        if (value !== undefined || value !== null) {
            const newValue = this.datepipe.transform(value, Constants.DATE_FMT_DATE_PLICKER_COMPONENT);
            const answers = this.component.get('formHeaderViewAnswerDetails').value;
            if (answers !== undefined && answers !== null && answers.length > 0) {
                answers[0].answerValue = newValue;
            } else {
                const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
                const newAnswer = new FormHeaderViewAnswerDetails();
                newAnswer.answerValue = newValue;
                newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
                newAnswer.isActive = true;
                anwerDetails.push(newAnswer);
                this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
            }
        }
    }

    
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
    
}