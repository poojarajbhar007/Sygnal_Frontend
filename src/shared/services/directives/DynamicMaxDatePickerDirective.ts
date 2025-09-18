import { Directive, Input, OnInit } from '@angular/core';
import { DatePickerComponent } from '@progress/kendo-angular-dateinputs';

@Directive({
  selector: '[appDynamicMaxDate]'
})
export class DynamicMaxDatePickerDirective implements OnInit {
  @Input() appDynamicMaxDate: Date;
  @Input() appDynamicMinDate: Date;

  constructor(private datePicker: DatePickerComponent) { }

  ngOnInit(): void {
    if (this.appDynamicMaxDate) {
      this.datePicker.max = this.appDynamicMaxDate;
    } else if(this.appDynamicMinDate) {
      this.datePicker.min = this.appDynamicMinDate;
    }
  }
}