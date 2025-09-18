import { Component, Input, Output, EventEmitter } from '@angular/core';
import { BaseElementComponent } from '../custom-base-component';
@Component({
    selector: 'app-text-numeric',
    templateUrl: './input-numeric.component.html',
    styleUrls: ['./input-numeric.component.scss']
})
export class InputNumericComponent extends BaseElementComponent{

    @Input() value: string;
    @Output() valueChange = new EventEmitter<string>();
    constructor() {
        super();
    }
    updateValue(value) {
        this.value = value;
        this.valueChange.emit(value);
    }

}