import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UntypedFormBuilder } from '@angular/forms';
import { DataStateChangeEvent, GridDataResult } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { ActivatedRoute } from '@angular/router';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { MatDialog } from '@angular/material/dialog';
import { Constants } from 'src/shared/constants/constant';
import { SubsidyRatesEditComponent } from './subsidy-rates-edit/subsidy-rates-edit.component';
import { SubsidyConstant } from '../models/subsidy-constant';

@Component({
  selector: 'app-subsdy-management-landing',
  templateUrl: './subsdy-management-landing.component.html',
  styleUrls: ['./subsdy-management-landing.component.scss']
})
export class SubsdyManagementLandingComponent implements OnInit {
  public gridData = new Map<Number, GridDataResult>();
  public state: State = {
    skip: 0,
    take: 10
  };
  router: any;
  formGroup: any;
  timeZones: any;
  public isLoading = false;
  private activeResults: any[];

  public readonly dateTimeFormatStr = Constants.DATE_FMT_SUBSIDY;
  public readonly hcSubsidyRateGrpCode = SubsidyConstant.hcSubsidyRateGrpCode;
  public readonly hcGFSubsidyRateGrpCode = SubsidyConstant.hcGFSubsidyRateGrpCode;
  public readonly dementiaSupplementGrpCode = SubsidyConstant.dementiaSupplementGrpCode;
  public readonly eachdSupplementGrpCode = SubsidyConstant.eachdSupplementGrpCode;
  public readonly oxygenSupplementGrpCode = SubsidyConstant.oxygenSupplementGrpCode;
  public readonly hcViabilitySupplementGrpCode = SubsidyConstant.hcViabilitySupplementGrpCode;
  public readonly ariaScoreGrpCode = SubsidyConstant.ariaScoreGrpCode;
  private readonly grpCodes = [this.hcSubsidyRateGrpCode, this.dementiaSupplementGrpCode,
  this.eachdSupplementGrpCode, this.oxygenSupplementGrpCode, this.hcViabilitySupplementGrpCode,
  this.ariaScoreGrpCode];
  private readonly approvedStatus = 46;
  public dateTimeConstantsFormat: string = Constants.DATE_FMT_SUBSIDY;

  constructor(private route: ActivatedRoute
    , public paginationService: PaginationConfigService
    , private _dataService: DataService
    , private configService: Configuration
    , private notificationService: NotificationHandlerService
    , private blockUIService: UILoaderService
    , public datepipe: DatePipe
    , public fb: UntypedFormBuilder
    , private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.loadDetails();
  }

  loadDetails(): void {
    this.isLoading = true;
    const url = this.configService.subsidySupplementController;
    var params: any = { statusId: this.approvedStatus };
    this._dataService.getAllByGet<any>(url, params)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //Bind grid data
            if (!_.isEmpty(data.returnObject)) {
              this.activeResults = data.returnObject;
              this.formulateData();
            }
          }
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
  });
}

  private formulateData(): void {
    this.grpCodes.forEach(code => {
      const filteredResults = this.activeResults.filter(s => code===1 && (s.subsidySupplementGroupCode === 1 || s.subsidySupplementGroupCode === 7) || ( code !== 1 && s.subsidySupplementGroupCode === code));
      const processedData = process(filteredResults, this.state);
      this.gridData.set(code, processedData);
});
}

  private postUpdateAction(result): void {
    if (result) {
      this.loadDetails();
    }
}

  openDialogSubsidySupplementRatesEdit(grpCode: Number, titleType: string): void {
    const dialogRef = this.dialog.open(SubsidyRatesEditComponent, {
      data: {
        groupCode: grpCode,
        title: this.getTranslatedTitle(titleType),
        submitCallback: (result) => this.postUpdateAction(result),
        longTitle: titleType === 'dementiaSupplement' ? true : false
      },
      width: '48%',
      height: '100%',
      panelClass: 'custom-dialog-wrapper',
      position: { right: '0', top: '0' }
});
}

  getTranslatedTitle(title: string): string {
    switch (title) {
      case 'hcSubsidyRates':
        return 'App.Dashboard.PriceList.SubsidyManagement.HomeCareSubsidyRates';
      case 'hcSupplements':
        return 'App.Dashboard.PriceList.SubsidyManagement.HomeCareSupplements';
      case 'dementiaSupplement':
        return 'App.Dashboard.PriceList.SubsidyManagement.DementiaCognitionVeteransSupplement';
      case 'eachdSupplement':
        return 'App.Dashboard.PriceList.SubsidyManagement.EACHDTopUpSupplement';
      case 'oxygenEnternalSupplement':
        return 'App.Dashboard.PriceList.SubsidyManagement.OxygenEnteralFeedingSupplements';
      case 'hcViabilitySupplements':
        return 'App.Dashboard.PriceList.SubsidyManagement.HomeCareViabilitySupplements';
      default:
        return '';
    }
  }
}


