import { Input, Directive } from '@angular/core';

@Directive()
export class BaseElementComponent {
    @Input() name: any;
    @Input() btnTxt: any;
    @Input() id: any;

    constructor() {
    }

}