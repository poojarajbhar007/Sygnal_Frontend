import { Component } from '@angular/core';
import { BaseElementComponent } from '../custom-base-component';

@Component({
    selector: 'app-button',
    templateUrl: './button.component.html',
    styleUrls: ['./button.component.scss']
})
export class ButtonComponent extends BaseElementComponent {

    constructor() {
        super();
    }



}