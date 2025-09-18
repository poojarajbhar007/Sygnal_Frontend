import { Component, Input, OnInit } from "@angular/core";
import { UntypedFormBuilder, UntypedFormGroup } from "@angular/forms";
import { ComponentBase } from "../common/component-base.component";
import { DomSanitizer } from "@angular/platform-browser";

@Component({
    selector: 'statement-directive',
    templateUrl: './statement.component.html'
})

export class StatementComponent extends ComponentBase  implements OnInit {

    @Input() component: UntypedFormGroup;
    public statement: any;

    private controllerName: string;

    constructor(public fb: UntypedFormBuilder, private sanitizer:DomSanitizer) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        this.statement = this.sanitizer.bypassSecurityTrustHtml(this.component.value.displayOrder + ' . ' + this.component.value.displayName);
    }
}