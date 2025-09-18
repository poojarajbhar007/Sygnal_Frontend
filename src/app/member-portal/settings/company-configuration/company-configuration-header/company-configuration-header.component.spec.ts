import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyConfigurationHeaderComponent } from './company-configuration-header.component';

describe('CompanyConfigurationHeaderComponent', () => {
  let component: CompanyConfigurationHeaderComponent;
  let fixture: ComponentFixture<CompanyConfigurationHeaderComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CompanyConfigurationHeaderComponent]
    });
    fixture = TestBed.createComponent(CompanyConfigurationHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
