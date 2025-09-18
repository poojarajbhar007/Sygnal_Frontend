import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QualityAndComplianceComponent } from './quality-and-compliance.component';

describe('QualityAndComplianceComponent', () => {
  let component: QualityAndComplianceComponent;
  let fixture: ComponentFixture<QualityAndComplianceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ QualityAndComplianceComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(QualityAndComplianceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
