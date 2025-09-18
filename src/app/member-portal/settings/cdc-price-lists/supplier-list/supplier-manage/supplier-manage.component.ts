import * as _ from 'underscore';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';

@Component({
  selector: 'app-supplier-manage',
  templateUrl: './supplier-manage.component.html',
  styleUrls: ['./supplier-manage.component.scss']
})
export class SupplierManageComponent implements OnInit {

  @Output() showSupplierManageView = new EventEmitter<boolean>();
  @Input('supplierId') supplierId: number;
  isEditView: boolean = false;
  currentSupplier: any = {};

  supplierFormGroup: UntypedFormGroup;
  private formControlNames = ['name'];

  constructor(private _dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private formHandlerService: FormHandlerService) { }

  ngOnInit(): void {
    this.initializeFormControls();
    if (this.supplierId && this.supplierId > 0)
      this.getSupplier();
  }

  private initializeFormControls() {
    this.supplierFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.supplierFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.enableControlls(this.supplierId ? false : true);
  }

  getSupplier() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.supplierController + this.configService.getSupplier;
    const params: any = {
      "id": this.supplierId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentSupplier = data.returnObject;
            this.supplierFormGroup.patchValue(this.currentSupplier);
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

  saveSupplier() {
    this.formHandlerService.formValidation(this.supplierFormGroup);
    if (this.supplierFormGroup.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.supplierController;

      let formValues: any = this.supplierFormGroup.getRawValue();
      let supplier: any = JSON.parse(JSON.stringify(this.currentSupplier));
      supplier.name = formValues.name;

      this._dataService.getAllByPost<any>(actionUrl, supplier)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentSupplier = data.returnObject;
              this.supplierId = this.currentSupplier.id;
              this.supplierFormGroup.patchValue(this.currentSupplier);
              this.editView(false);

              this.notificationService.sucess(null);
            }
            else {
              this.notificationService.error(data.messages[0].description);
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
  }

  editView(setEditView: boolean) {
    this.isEditView = setEditView;
    this.enableControlls(setEditView);
  }

  enableControlls(isEnable: boolean) {

    isEnable ? this.supplierFormGroup.enable() : this.supplierFormGroup.disable();
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.editView(false);
    }
    else
      this.showSupplierManageView.emit(false);
  }

}
