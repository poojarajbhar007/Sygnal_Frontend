import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CancelEvent, DataStateChangeEvent, GridDataResult, PagerSettings, SaveEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';

@Component({
  selector: 'app-employment-mapping',
  templateUrl: './employment-mapping.component.html',
  styleUrls: ['./employment-mapping.component.scss']
})
export class EmploymentMappingComponent implements OnInit {

  @Input() employeeId: number;
  isOpened: boolean = false;
  public gridData: GridDataResult;
  public state: State = {
    skip: 0,
    take: 10
  };
  public paginationConfig: PagerSettings;
  private data = [];
  public businessPartnerList: any[] = [];
  private editedRowIndex: number;
  public formGroup: UntypedFormGroup;
  isLoading = false;
  public isDeleteChecked = false;
  public defaultVendor = {
    name: '----- Select Vendor -----',
    id: null
  };

  constructor(private route: ActivatedRoute
    , private blockUIService: UILoaderService
    , private configs: Configuration
    , private dataService: DataService
    , private globalSharedService: GlobalSharedService
    , private notificationService: NotificationHandlerService) { }

  ngOnInit(): void {
    this.getAllVendors();
    this.retrive();
  }

  retrive() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.employeeController + this.configs.getBusinessPartnersSubsidiaryMapping;
    var params: any = {
      EmployeeId: Number(this.employeeId)
    };

    this.dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {

          if (!data.isError) {
            //Bind initial data
            if (!_.isEmpty(data.returnObject)) {
              this.data = data.returnObject.employeementMapping;
              this.gridData = process(data.returnObject.employeementMapping, this.state);
            }
          }
          this.blockUIService.stopBlockUILoader();
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
        });


  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.data, this.state);
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  getSubsidaryName(data: any) {

    var dsds = data.map((item) => { return item.vendorName }).join(',');
    return data.map((item) => { return item.vendorName }).join(',');
  }

  getAllVendors() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.businessPartnerController;

    this.dataService.getAllByGet<any>(url)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //Bind grid data
            if (!_.isEmpty(data.returnObject)) {
              this.businessPartnerList = data.returnObject.filter(data => data.isActive == true);

            }
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

  public editHandler({ sender, rowIndex, dataItem }) {
    this.closeEditor(sender);
    this.createFormGroup(dataItem);

    this.editedRowIndex = rowIndex;

    sender.editRow(rowIndex, this.formGroup);
  }

  private closeEditor(grid, rowIndex = this.editedRowIndex) {
    grid.closeRow(rowIndex);
    this.editedRowIndex = undefined;
    this.formGroup = undefined;
  }

  createFormGroup(dataItem) {

    this.formGroup = new UntypedFormGroup({
      vendor: new UntypedFormControl(dataItem?.vendor?.vendorId, Validators.required),
     
    });
   
  }

  public saveHandler({ sender, rowIndex, formGroup, isNew, dataItem }: SaveEvent, parentItem: any) {
    const formValues = formGroup.getRawValue();
    if(formValues['vendor']) {
      let self = this;
      const vendorId = formValues['vendor'];

      this.blockUIService.startBlockUILoader();
  
      let saveObj = {EmployeeId:this.employeeId ,SubsidiaryId:dataItem.subsidiaryId,VendorId:vendorId};

      const url = this.configs.employeeController + "AddBusinessPartnersSubsidiaryMapping";
      this.dataService.add<any>(url, saveObj)
          .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
          .subscribe(data => {
              if (data != null) {
                  if (!data.isError) {
                    
                      this.closeEditor(sender);
                      this.globalSharedService.initEmployeeEdited(true);
                      this.retrive();
                      this.notificationService.sucess(null);                            
                  }
                  else {
                      this.notificationService.error(data.messages[0].description);
                  }
              }
          },
              error => () => {
                  this.notificationService.error(null);
              });
    }
  }

  public getVendor(id: number): any {
    
    return this.businessPartnerList.find((x) => x.id === id);
  }

  public cancelHandler({ sender, rowIndex }: CancelEvent): void {
    this.closeEditor(sender, rowIndex);
  }

}
