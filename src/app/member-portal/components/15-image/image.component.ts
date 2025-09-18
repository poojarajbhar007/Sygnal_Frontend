import { Component, Input, OnInit, SimpleChanges } from "@angular/core";
import { UntypedFormBuilder, UntypedFormGroup } from "@angular/forms";
import { DomSanitizer } from '@angular/platform-browser';
import { ComponentBase } from "../common/component-base.component";
import { FormHeaderViewSectionComponentAttachment } from "../models/form-header-view-section-component-attachment";

@Component({
    selector: 'image-directive',
    templateUrl: './image.component.html',
    styleUrls: ['./image.component.scss']
})

export class ImageComponent extends ComponentBase implements OnInit {

    

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    attachments: Array<FormHeaderViewSectionComponentAttachment> = new Array<FormHeaderViewSectionComponentAttachment>();

    constructor(public t: DomSanitizer, public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.attachments = this.component.get('formHeaderViewSectionComponentAttachment').value;
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }

}