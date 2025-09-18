import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CreateBillingTotalHoursComponent } from '../../billing/create-billing-total-hours/create-billing-total-hours.component';
@Component({
  selector: 'app-client-expense-create',
  templateUrl: './client-expense-create.component.html',
  styleUrls: ['./client-expense-create.component.scss']
})
export class ClientExpenseCreateComponent implements OnInit {
  private submitCallback;

  public minDate = new Date();
  public maxDate = new Date();
  public subsidiryList: any[] = [];
  private formControlNames = ['fromDate', 'toDate', 'subsidiaries'];
  public filtrationFormGroup: UntypedFormGroup;


  constructor(private router: Router, private blockUIService: UILoaderService,
    private paginationService: PaginationConfigService,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    private configService: Configuration,
    private formsHandler: FormHandlerService,
    private route: ActivatedRoute, private _dialogRef: MatDialogRef<ClientExpenseCreateComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) { 
      this.subsidiryList = data.subsidiryList;
      this.submitCallback = data.submitCallback;
    }

  public ngOnInit(): void {
    this.initializeFormControls();
  }

  public resetFiltrationParams() {
    this.filtrationFormGroup.markAsUntouched();
    this.filtrationFormGroup.reset();
    this._dialogRef.close();
  }

  private initializeFormControls() {

    this.filtrationFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.filtrationFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.filtrationFormGroup.get('fromDate').valueChanges.subscribe((value) => {
      this.minDate = value;
    })

    this.filtrationFormGroup.get('toDate').valueChanges.subscribe((value) => {
      this.maxDate = value;
    })
  }
  
  download() {
    if (this.filtrationFormGroup.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.clientExpensesController + this.configService.initiateClientExpenseExport;

      const params: any = {
        fromDate: moment(this.filtrationFormGroup.get('fromDate').value).utcOffset(0, true).format(),//this.datepipe.transform(this.searchForm.get('fromDate').value, 'yyyy-MM-dd'),
        toDate: moment(this.filtrationFormGroup.get('toDate').value).utcOffset(0, true).format(),//this.datepipe.transform(this.searchForm.get('toDate').value, 'yyyy-MM-dd'),
        subsidiaries: this.filtrationFormGroup.get('subsidiaries').value.length === this.subsidiryList.length ? null : this.filtrationFormGroup.get('subsidiaries').value?.map(s => s.referenceId).toString(),
        expenseStatus: null
      };
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              if (!!this.submitCallback) {
                this.submitCallback(true);
              }
              this._dialogRef.close();
            }
            else {
              this.notificationService.errorMultiple(data.messages);
            }
          }
          else {
            this.notificationService.error(null);
          }
        },
          error => {
            this.notificationService.error(null);
          });
    }
    else {
      this.formsHandler.formValidation(this.filtrationFormGroup);
    }
  }
  
}
