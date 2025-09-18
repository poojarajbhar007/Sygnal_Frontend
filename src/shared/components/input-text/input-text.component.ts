import { Component, Input, Output, EventEmitter } from '@angular/core';
import { BaseElementComponent } from '../custom-base-component';
@Component({
    selector: 'app-text-input',
    templateUrl: './input-text.component.html',
    styleUrls: ['./input-text.component.scss']
})
export class InputTextComponent extends BaseElementComponent{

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