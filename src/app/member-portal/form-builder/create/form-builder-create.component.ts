import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
    selector: 'form-builder-create-component',
    templateUrl: './form-builder-create.component.html'
})

export class FormBuilderCreateComponent {
    public id: number;
    public formCategoryId = 1;
    public isView = false;
    public isCopy = false;

    constructor(private router: Router, private route: ActivatedRoute) {

        this.id = this.route.snapshot.params['id'] === undefined ? 0 : parseInt(this.route.snapshot.params['id']);
        this.isView = this.route.snapshot.params['isView'] === undefined ? false : this.route.snapshot.params['isView'] === 'false' ? false : true;
        this.formCategoryId = this.route.snapshot.params['formCategoryId'] === undefined ? -1 : this.route.snapshot.params['formCategoryId'];
        this.isCopy = this.route.snapshot.params['isCopy'] === undefined ? false : this.route.snapshot.params['isCopy'] === 'false' ? false : true;          
    }
}

