import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';
import * as _ from 'underscore';
import { FormHeaderViewSectionComponentOption } from '../models/form-header-view-section-component-option';

@Component({
    selector: 'choice-multiple-selection-directive',
    templateUrl: './choice-multiple-selection.component.html'
})

export class ChoiceMultipleSelectionComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
    public options: FormHeaderViewSectionComponentOption[];

    constructor(public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.options = this.component.get('formHeaderViewSectionComponentOption').value;
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        const answers = this.component.get('formHeaderViewAnswerDetails').value;
        const referencedMultiOptions = this.component.get('formStaticReferenceAnswer')?.value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            if (this.options !== null && this.options !== undefined) {
                answers.forEach(x => {
                    let filteredOption = this.options.filter(f => f.formHeaderSectionComponentOptionId == +x.formHeaderSectionComponentOptionId);
                    if (filteredOption !== null && filteredOption.length > 0) {
                        x.optionDisplayName = filteredOption[0].optionDisplayName;
                    }
                });
            }
            this.component.get([this.controllerName]).patchValue(answers);
        }
        else if (referencedMultiOptions) {
            var splitOptions = referencedMultiOptions.split(',');
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();

            _.each(splitOptions, function (optionDisplayOrder) {
                
                const displayOrder = parseInt(optionDisplayOrder);
                var filteredOption = _.filter(this.options, function (option) {
                    return option.optionDisplayOrder === displayOrder;
                }, this);

                if (filteredOption && filteredOption.length > 0) {
                    const answer = new FormHeaderViewAnswerDetails();
                    answer.answerValue = filteredOption[0].formHeaderSectionComponentOptionId.toString();
                    answer.formHeaderSectionComponentId = filteredOption[0].formHeaderSectionComponentId;
                    answer.formHeaderSectionComponentOptionId = filteredOption[0].formHeaderSectionComponentOptionId;
                    answer.isActive = true;
                    anwerDetails.push(answer);
                }
            }, this)

            if (anwerDetails.length > 0) {
                const referencedAnswer = new FormHeaderViewAnswerDetails();
                this.component.get([this.controllerName]).patchValue(anwerDetails);
                this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);

            }
           
        }
    }

    onChange() {
        const answers = this.component.get([this.controllerName]).value;
        const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
        if (answers !== undefined && answers !== null && answers.length > 0) {
            answers.forEach(item => {
                const answer = new FormHeaderViewAnswerDetails();
                answer.answerValue = item.formHeaderSectionComponentOptionId.toString();
                answer.formHeaderSectionComponentId = item.formHeaderSectionComponentId;
                answer.formHeaderSectionComponentOptionId = item.formHeaderSectionComponentOptionId;
                answer.isActive = true;
                anwerDetails.push(answer);
            });
        }
        this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
    
}