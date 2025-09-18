import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({ templateUrl: './form-builder-signature-view.component.html' })

export class FormBuilderSignatureViewComponent implements OnInit {

    public formHeaderId: number;
    public userId: number;
    public formHeaderAnswerId: number;

    constructor(private route: ActivatedRoute) {
        this.formHeaderAnswerId = this.route.snapshot.params['formHeaderAnswerId'] === undefined ? 0 : parseInt(this.route.snapshot.params['formHeaderAnswerId']);
        this.formHeaderId = this.route.snapshot.params['formHeaderId'] === undefined ? 0 : parseInt(this.route.snapshot.params['formHeaderId']);
        this.userId = this.route.snapshot.params['userId'] === undefined ? 0 : parseInt(this.route.snapshot.params['userId']);
    }

    ngOnInit() {
    }

}